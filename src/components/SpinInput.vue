<template>
  <span class="spin-input" :class="attrs.class" :style="attrs.style">
    <input
      ref="input"
      type="text"
      :value="text"
      :placeholder="placeholder"
      autocomplete="off"
      spellcheck="false"
      @focus="focused = true"
      @input="handleInput"
      @blur="commit"
      @keydown.enter.prevent="$event.currentTarget.blur()"
      @keydown.esc="cancel"
      @keydown.up.prevent="step($event.shiftKey ? 10 : 1)"
      @keydown.down.prevent="step($event.shiftKey ? -10 : -1)"
      v-bind="inputAttrs"
    />
    <span class="spin-buttons">
      <button v-for="dir in [1, -1]" :key="dir" type="button" tabindex="-1" class="spin-button"
        :aria-label="`${attrs['aria-label'] || 'Value'} ${dir > 0 ? 'increase' : 'decrease'}`"
        :disabled="!Number.isFinite(modelValue)"
        @pointerdown.prevent="startRepeat(dir, $event)" @pointerup="stopRepeat" @pointerleave="stopRepeat"
        @pointercancel="stopRepeat" @click="$event.detail === 0 && step(dir)" @contextmenu.prevent>
        <svg viewBox="0 0 10 6" aria-hidden="true"><path :d="dir > 0 ? 'M1 5l4-4 4 4' : 'M1 1l4 4 4-4'" /></svg>
      </button>
    </span>
  </span>
</template>

<script setup>
import { ref, computed, watch, nextTick, useAttrs, onBeforeUnmount } from 'vue';

defineOptions({ inheritAttrs: false });

// Text field with vertical up/down spinners (click, hold to repeat, ArrowUp/Down,
// Shift = x10). While focused, the typed text is never rewritten by outside
// updates (no cursor jumps). Values that are "complete" apply live; anything
// else the parser accepts applies on Enter/blur. Rejected or clamped values
// snap back to the accepted model value. Emits adjust-start/-end around holds
// so callers can treat a repeat burst as one gesture.
const props = defineProps({
  modelValue: { type: Number, required: true },
  parse: { type: Function, required: true },
  format: { type: Function, required: true },
  isComplete: { type: Function, default: () => false },
  step: { type: Number, default: 1 },
  min: { type: Number, default: 0 },
  max: { type: Number, default: Infinity },
  placeholder: { type: String, default: '' }
});
const emit = defineEmits(['update:modelValue', 'adjust-start', 'adjust-end']);
const attrs = useAttrs();
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

const input = ref(null);
const display = value => Number.isFinite(value) ? props.format(value) : '';
const text = ref(display(props.modelValue));
const focused = ref(false);

watch(() => props.modelValue, value => {
  if (!focused.value) text.value = display(value);
});

function handleInput(event) {
  text.value = event.target.value;
  const value = props.parse(text.value);
  if (value !== null && props.isComplete(text.value.trim())) emit('update:modelValue', value);
}

async function commit() {
  const value = props.parse(text.value);
  if (value !== null && value !== props.modelValue) emit('update:modelValue', value);
  await nextTick();
  focused.value = false;
  text.value = display(props.modelValue);
}

function cancel(event) {
  text.value = display(props.modelValue);
  event.currentTarget.blur();
}

async function step(count) {
  const typed = focused.value ? props.parse(text.value) : null;
  const base = typed ?? props.modelValue;
  if (!Number.isFinite(base)) return;
  // Snap to the step grid first, so 01:30:27 + 1 min -> 01:31:00.
  const snapped = count > 0 ? Math.floor(base / props.step + 1e-9) : Math.ceil(base / props.step - 1e-9);
  const next = Math.min(props.max, Math.max(props.min, (snapped + count) * props.step));
  if (next !== props.modelValue) emit('update:modelValue', Number(next.toFixed(6)));
  await nextTick();
  const el = input.value;
  const caret = el && document.activeElement === el ? el.selectionStart : null;
  text.value = display(props.modelValue);
  if (caret !== null) {
    await nextTick();
    el.setSelectionRange(caret, caret);
  }
}

let delay = null;
let timer = null;
function startRepeat(dir, event) {
  if (event.button !== 0) return;
  emit('adjust-start');
  step(dir);
  delay = setTimeout(() => { timer = setInterval(() => step(dir), 70); }, 400);
}
function stopRepeat() {
  if (delay === null && timer === null) return;
  clearTimeout(delay); clearInterval(timer);
  delay = timer = null;
  emit('adjust-end');
}
onBeforeUnmount(stopRepeat);
</script>

<style scoped>
.spin-input { position: relative; display: inline-flex; align-items: stretch; }
.spin-input input { width: 100%; padding-right: 26px !important; }
.spin-buttons { position: absolute; top: 2px; right: 2px; bottom: 2px; width: 20px; display: flex; flex-direction: column; }
.spin-button { flex: 1; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: 4px;
  background: transparent; color: #6b7280; cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
.spin-button:hover:not(:disabled) { background: #eef0fb; color: #354cc4; }
.spin-button:active:not(:disabled) { background: #dfe3f8; }
.spin-button:disabled { opacity: .35; cursor: default; }
.spin-button svg { width: 9px; height: 6px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
</style>
