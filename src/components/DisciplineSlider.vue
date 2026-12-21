<template>
  <div class="discipline-slider" :class="[`discipline-${discipline}`, { locked: isLocked }]">
    <div class="discipline-header">
      <div class="discipline-info">
        <span class="discipline-icon">{{ icon }}</span>
        <span class="discipline-name">{{ label }}</span>
      </div>
      <div class="discipline-stats">
        <TimeInput
          class="discipline-time"
          :model-value="modelValue"
          :aria-label="`${label} time`"
          @update:model-value="handleTimeInput"
          @focus="emit('adjust-start')"
          @blur="emit('adjust-end')"
        />
        <label v-if="showDistribution" class="percentage-input">
          <input
            type="number"
            :value="percentage"
            min="0"
            max="100"
            step="1"
            :aria-label="`${label} percentage`"
            @focus="emit('adjust-start')"
            @input="handlePercentageInput"
            @blur="finishPercentageInput"
            @keydown.enter="blurInput"
          />
          <span>%</span>
        </label>
        <label v-if="showDistribution" class="toggle-switch">
          <input
            type="checkbox"
            :checked="isLocked"
            :aria-label="`${label} lock`"
            @change="toggleLock"
          />
          <span class="toggle-slider"></span>
          <span class="toggle-label">{{ isLocked ? 'Locked' : 'Unlocked' }}</span>
        </label>
      </div>
    </div>
    
    <div class="slider-container">
      <input
        type="range"
        :min="0"
        :max="maxValue"
        step="1"
        :value="modelValue"
        :aria-label="`${label} duration slider`"
        :aria-valuetext="formattedTime"
        @pointerdown="emit('adjust-start')"
        @input="handleInput"
        @change="emit('adjust-end')"
        @blur="emit('adjust-end')"
        class="slider"
      />
    </div>
    
    <div v-if="paceValue" class="pace-info">
      <input
        type="text"
        :value="paceInput"
        :aria-label="`${label} pace or speed`"
        @input="handlePaceInput"
        @focus="isEditingPace = true; emit('adjust-start')"
        @blur="finishPaceInput"
        @keydown.enter="blurInput"
      />
      <span>{{ paceUnit }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, nextTick } from 'vue';
import TimeInput from './TimeInput.vue';
import { secondsToTime, calculatePercentage } from '../utils/timeUtils';

const props = defineProps({
  discipline: {
    type: String,
    required: true
  },
  label: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  modelValue: {
    type: Number,
    required: true
  },
  maxValue: {
    type: Number,
    required: true
  },
  totalTime: {
    type: Number,
    required: true
  },
  paceInfo: {
    type: String,
    default: ''
  },
  paceValue: {
    type: String,
    default: ''
  },
  paceUnit: {
    type: String,
    default: ''
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  showDistribution: {
    type: Boolean,
    default: true
  }
});

const emit = defineEmits(['update:modelValue', 'update:paceInfo', 'toggle-lock', 'adjust-start', 'adjust-end']);

const formattedTime = computed(() => {
  return secondsToTime(props.modelValue);
});

const paceInput = ref(props.paceValue);
const isEditingPace = ref(false);

const percentage = computed(() => {
  return calculatePercentage(props.modelValue, props.totalTime);
});

watch(
  () => props.paceValue,
  (value) => {
    if (!isEditingPace.value) {
      paceInput.value = value;
    }
  }
);

// A rejected or clamped value leaves the prop unchanged, so Vue would not
// re-render; snap the DOM back to the accepted value explicitly.
async function syncDom(element, value) {
  await nextTick();
  if (Number(element.value) !== value()) element.value = value();
}

function handleInput(event) {
  emit('adjust-start');
  emit('update:modelValue', parseInt(event.target.value, 10));
  syncDom(event.target, () => props.modelValue);
}

function handleTimeInput(seconds) {
  emit('update:modelValue', props.showDistribution ? Math.min(seconds, props.maxValue) : seconds);
}

function handlePercentageInput(event) {
  if (event.target.value.trim() === '') return;
  const percentageValue = Math.max(0, Math.min(100, Number(event.target.value) || 0));
  emit('update:modelValue', Math.round((percentageValue / 100) * props.totalTime));
}

function finishPercentageInput(event) {
  event.target.value = percentage.value;
  emit('adjust-end');
}

function handlePaceInput(event) {
  const value = event.target.value;
  paceInput.value = value;

  const normalizedValue = normalizePaceValue(value);
  if (normalizedValue !== null) {
    emit('update:paceInfo', normalizedValue);
  }
}

function finishPaceInput() {
  isEditingPace.value = false;

  // The parent may clamp/reject a pace to keep locked triathlon splits valid.
  paceInput.value = props.paceValue;
  emit('adjust-end');
}

function normalizePaceValue(value) {
  const rawValue = String(value || '').trim();
  if (!rawValue) return null;

  if (props.discipline === 'bike') {
    const normalizedSpeed = rawValue.replace(',', '.');
    if (!/^\d+(?:\.\d+)?$/.test(normalizedSpeed) || Number(normalizedSpeed) <= 0) return null;
    return normalizedSpeed;
  }

  const match = rawValue.match(/^(\d{1,5}):([0-5]\d)$/);
  if (!match) return null;

  const minutes = Number(match[1]);
  const secondsText = match[2];
  const seconds = Number(secondsText);

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function toggleLock() {
  emit('toggle-lock', props.discipline);
}

function blurInput(event) {
  event.currentTarget.blur();
}
</script>

<style scoped>
.discipline-slider {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: box-shadow 0.2s;
}

.discipline-slider:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.discipline-slider.locked {
  background: #f5f5f5;
  border: 2px solid #ffa726;
}

.discipline-slider.locked .slider {
  opacity: 0.6;
}

.discipline-header {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.discipline-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.discipline-stats {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.toggle-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
  position: absolute;
}

.toggle-slider {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
  background-color: #ccc;
  border-radius: 24px;
  transition: background-color 0.3s;
}

.toggle-slider::before {
  content: '';
  position: absolute;
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  border-radius: 50%;
  transition: transform 0.3s;
}

.toggle-switch input:checked + .toggle-slider {
  background-color: #ffa726;
}

.toggle-switch input:focus-visible + .toggle-slider {
  outline: 3px solid #354cc4;
  outline-offset: 3px;
}

.toggle-switch input:checked + .toggle-slider::before {
  transform: translateX(20px);
}

.toggle-label {
  font-size: 12px;
  font-weight: 600;
  color: #666;
  min-width: 60px;
}

.toggle-switch input:checked ~ .toggle-label {
  color: #ffa726;
}

.discipline-icon {
  font-size: 24px;
}

.discipline-name {
  font-weight: 600;
  font-size: 16px;
  color: #2c3e50;
}

.discipline-time,
.percentage-input input {
  border: 1px solid #ddd;
  border-radius: 6px;
  background: white;
  font-family: 'Courier New', monospace;
  font-weight: 700;
  color: #2c3e50;
}

.discipline-time {
  width: 104px;
  padding: 6px 8px;
  font-size: 18px;
}

.percentage-input {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 8px;
  font-size: 14px;
  font-weight: 600;
  border-radius: 6px;
  background: #f0f0f0;
  color: #666;
}

.percentage-input input {
  width: 48px;
  padding: 2px 4px;
  border-color: transparent;
  background: transparent;
  font-size: 14px;
  text-align: right;
}

.discipline-time:focus,
.percentage-input input:focus {
  outline: none;
  border-color: currentColor;
}

.slider-container {
  margin: 12px 0;
}

.slider {
  width: 100%;
  height: 8px;
  border-radius: 4px;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
  cursor: pointer;
  touch-action: pan-y;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  border: 3px solid currentColor;
  cursor: pointer;
  transition: transform 0.2s;
}

.slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
}

.slider::-moz-range-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  border: 3px solid currentColor;
  cursor: pointer;
  transition: transform 0.2s;
}

.slider::-moz-range-thumb:hover {
  transform: scale(1.2);
}

.pace-info {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  text-align: right;
  margin-top: 8px;
  color: #666;
  font-size: 13px;
  font-style: italic;
}

.pace-info input {
  width: 70px;
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 6px;
  color: #666;
  font-size: 13px;
  font-style: italic;
  text-align: right;
}

.pace-info input:focus {
  outline: none;
  border-color: currentColor;
}

/* Discipline-specific colors */
.discipline-swim .slider {
  background: linear-gradient(to right, #e3f2fd 0%, #2196f3 100%);
  color: #2196f3;
}

.discipline-t1 .slider {
  background: linear-gradient(to right, #fff3e0 0%, #ff9800 100%);
  color: #ff9800;
}

.discipline-bike .slider {
  background: linear-gradient(to right, #f3e5f5 0%, #9c27b0 100%);
  color: #9c27b0;
}

.discipline-t2 .slider {
  background: linear-gradient(to right, #fff3e0 0%, #ff9800 100%);
  color: #ff9800;
}

.discipline-run .slider {
  background: linear-gradient(to right, #e8f5e9 0%, #4caf50 100%);
  color: #4caf50;
}

.discipline-swim .percentage-input {
  background: #e3f2fd;
  color: #1976d2;
}

.discipline-t1 .percentage-input,
.discipline-t2 .percentage-input {
  background: #fff3e0;
  color: #f57c00;
}

.discipline-bike .percentage-input {
  background: #f3e5f5;
  color: #7b1fa2;
}

.discipline-run .percentage-input {
  background: #e8f5e9;
  color: #388e3c;
}
</style>
