<template>
  <input
    type="text"
    :value="text"
    placeholder="HH:MM:SS"
    autocomplete="off"
    spellcheck="false"
    @focus="focused = true"
    @input="handleInput"
    @blur="commit"
    @keydown.enter.prevent="$event.currentTarget.blur()"
    @keydown.esc="cancel"
  />
</template>

<script setup>
import { ref, watch, nextTick } from 'vue';
import { secondsToTime, isValidTimeFormat, parseTimeInput } from '../utils/timeUtils';

// Free-text duration field. While focused the typed text is never rewritten
// (no cursor jumps); complete HH:MM:SS values apply live, anything else that
// parses (e.g. "13000", "1:5:0") applies on Enter/blur. Rejected or clamped
// values snap back to the accepted model value after commit.
const props = defineProps({ modelValue: { type: Number, required: true } });
const emit = defineEmits(['update:modelValue']);

const text = ref(secondsToTime(props.modelValue));
const focused = ref(false);

watch(() => props.modelValue, value => {
  if (!focused.value) text.value = secondsToTime(value);
});

function handleInput(event) {
  text.value = event.target.value;
  if (isValidTimeFormat(text.value.trim())) emit('update:modelValue', parseTimeInput(text.value));
}

async function commit() {
  const seconds = parseTimeInput(text.value);
  if (seconds !== null && seconds !== props.modelValue) emit('update:modelValue', seconds);
  await nextTick();
  focused.value = false;
  text.value = secondsToTime(props.modelValue);
}

function cancel(event) {
  text.value = secondsToTime(props.modelValue);
  event.currentTarget.blur();
}
</script>
