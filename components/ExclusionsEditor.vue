<script lang="ts" setup>
import { drawAssignment, type Exclusion } from '~/utils/assignment';

const props = defineProps<{
  /** `key` identifies the member in [exclusions] */
  members: { key: string; name: string }[];
}>();

const exclusions = defineModel<Exclusion[]>({ required: true });

const { locale } = useI18n();

const namedMembers = computed(() => props.members.filter((m) => m.name.trim() !== ''));
const isNamed = (key: string) => namedMembers.value.some((m) => m.key === key);
const nameOf = (key: string) => props.members.find((m) => m.key === key)?.name ?? '';

/** Exclusions limited to named members. Members without a name are left out, and so are exclusions with fewer than two left */
const visibleExclusions = computed(() =>
  exclusions.value
    .map((exclusion) => ({ exclusion, keys: exclusion.filter(isNamed) }))
    .filter(({ keys }) => keys.length >= 2)
);

/** Splits the names into list parts, e.g. "Anna, Ben and Clara", so the names can be highlighted */
const nameListParts = (keys: string[]) =>
  new Intl.ListFormat(locale.value, { type: 'conjunction' }).formatToParts(keys.map(nameOf));

const selected = ref<string[]>([]);
const selectedNamed = computed(() => selected.value.filter(isNamed));
const toggle = (key: string) => {
  selected.value = selected.value.includes(key)
    ? selected.value.filter((k) => k !== key)
    : [...selected.value, key];
};

/** A selection that is fully contained in an existing exclusion wouldn't change anything */
const isCovered = (keys: string[]) =>
  visibleExclusions.value.some((visible) => keys.every((key) => visible.keys.includes(key)));
const canAdd = computed(() => selectedNamed.value.length >= 2 && !isCovered(selectedNamed.value));

const add = () => {
  if (!canAdd.value) return;
  exclusions.value = [...exclusions.value, selectedNamed.value];
  selected.value = [];
};

const remove = (exclusion: Exclusion) => {
  exclusions.value = exclusions.value.filter((e) => e !== exclusion);
};

const isImpossible = computed(() =>
  drawAssignment(namedMembers.value.map((m) => m.key), visibleExclusions.value.map((v) => v.keys), [])
    .state === 'impossible'
);

defineExpose({ isImpossible });
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-for="{ exclusion, keys } in visibleExclusions" :key="exclusion.join('-')"
      class="flex items-center gap-3 pl-4 pr-2 py-1 rounded-lg bg-base-200">
      <i class="las la-user-slash text-xl"></i>
      <i18n-t keypath="exclusions.group" tag="span">
        <span><template v-for="(part, index) in nameListParts(keys)" :key="index"><b
              v-if="part.type === 'element'">{{ part.value }}</b><template v-else>{{ part.value
              }}</template></template></span>
      </i18n-t>
      <button type="button" class="ml-auto btn btn-ghost btn-sm" @click="remove(exclusion)"
        :aria-label="$t('exclusions.remove')">
        <i class="las la-times text-lg"></i>
      </button>
    </div>

    <p class="text-sm text-neutral">{{ $t('exclusions.select') }}</p>
    <div class="flex flex-wrap items-center gap-2">
      <button v-for="member in namedMembers" :key="member.key" type="button" class="btn btn-sm"
        :class="selected.includes(member.key) ? 'btn-primary' : 'btn-outline'"
        :aria-pressed="selected.includes(member.key)" @click="toggle(member.key)">
        {{ member.name }}
      </button>
      <button type="button" class="btn btn-sm ml-auto" :class="{ 'btn-primary': canAdd }" :disabled="!canAdd"
        @click="add">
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
