<script lang="ts" setup>
import { drawAssignment, type Exclusion } from '~/utils/assignment';

const props = defineProps<{
  /** `key` identifies the member in [exclusions] */
  members: { key: string; name: string }[];
}>();

const exclusions = defineModel<Exclusion[]>({ required: true });

const namedMembers = computed(() => props.members.filter((m) => m.name.trim() !== ''));
const nameOf = (key: string) => props.members.find((m) => m.key === key)?.name ?? '';

const visibleExclusions = computed(() =>
  exclusions.value.filter((pair) => pair.every((key) => namedMembers.value.some((m) => m.key === key)))
);

const first = ref('');
const second = ref('');
const isExcluded = (a: string, b: string) =>
  exclusions.value.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
const canAdd = computed(() => first.value && second.value && first.value !== second.value &&
  !isExcluded(first.value, second.value));

const add = () => {
  if (!canAdd.value) return;
  exclusions.value = [...exclusions.value, [first.value, second.value]];
  first.value = '';
  second.value = '';
};

const remove = (pair: Exclusion) => {
  exclusions.value = exclusions.value.filter((p) => p !== pair);
};

const isImpossible = computed(() =>
  drawAssignment(namedMembers.value.map((m) => m.key), visibleExclusions.value, []).state === 'impossible'
);

defineExpose({ isImpossible });
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-for="pair in visibleExclusions" :key="pair.join('-')"
      class="flex items-center gap-3 pl-4 pr-2 py-1 rounded-lg bg-base-200">
      <i class="las la-user-slash text-xl"></i>
      <i18n-t keypath="exclusions.pair" tag="span">
        <b>{{ nameOf(pair[0]) }}</b>
        <b>{{ nameOf(pair[1]) }}</b>
      </i18n-t>
      <button type="button" class="ml-auto btn btn-ghost btn-sm" @click="remove(pair)"
        :aria-label="$t('exclusions.remove')">
        <i class="las la-times text-lg"></i>
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <select class="select select-bordered grow" v-model="first">
        <option value="" disabled>{{ $t('exclusions.select') }}</option>
        <option v-for="member in namedMembers" :key="member.key" :value="member.key">{{ member.name }}</option>
      </select>
      <span>&</span>
      <select class="select select-bordered grow" v-model="second">
        <option value="" disabled>{{ $t('exclusions.select') }}</option>
        <option v-for="member in namedMembers" :key="member.key" :value="member.key"
          :disabled="member.key === first">{{ member.name }}</option>
      </select>
      <button type="button" class="btn" :class="{ 'btn-primary': canAdd }" :disabled="!canAdd" @click="add">
        <i class="las la-plus text-lg"></i>
        {{ $t('exclusions.add') }}
      </button>
    </div>

    <p v-if="isImpossible" class="text-error flex items-center gap-2">
      <i class="las la-exclamation-triangle text-xl"></i>
      {{ $t('exclusions.impossible') }}
    </p>
  </div>
</template>
