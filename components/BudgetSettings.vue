<script lang="ts" setup>
const defaultTargetBudget = 20;

/** The target budget per person, or null if everyone sets individual budgets */
const fixedBudget = defineModel<number | null>('fixedBudget', { required: true });
const hasMaxBudget = defineModel<boolean>('hasMaxBudget', { required: true });
const maxBudget = defineModel<number>('maxBudget', { required: true });

const lastTargetBudget = ref(fixedBudget.value ?? defaultTargetBudget);
watch(fixedBudget, (value) => {
  if (value !== null) lastTargetBudget.value = value;
});

const individualBudgets = computed(() => fixedBudget.value === null);
const toggleIndividualBudgets = () => {
  fixedBudget.value = individualBudgets.value ? lastTargetBudget.value : null;
};
</script>

<template>
  <div class="form-control w-full">
    <template v-if="!individualBudgets">
      <h1 class="text-lg mb-2">{{ $t('groupSettings.targetBudget') }}</h1>
      <p class="text-neutral mb-2">{{ $t('groupSettings.targetBudgetDescription') }}</p>
      <label class="input input-bordered flex items-center gap-4">
        <input class="w-full" type="number" v-model="fixedBudget" :min="1" :placeholder="`${defaultTargetBudget}`" />
        <span>€</span>
      </label>
    </template>
    <h1 v-else class="text-lg mb-2">{{ $t('groupSettings.budget') }}</h1>

    <details class="mt-3" :open="individualBudgets">
      <summary class="cursor-pointer text-neutral">{{ $t('groupSettings.advancedBudgeting') }}</summary>

      <div class="mt-3 flex flex-col gap-3">
        <p class="text-neutral">{{ $t('groupSettings.individualBudgetsDescription') }}</p>
        <label class="mx-1">
          <input type="checkbox" :checked="individualBudgets" @change="toggleIndividualBudgets" />
          <span class="ml-2">{{ $t('groupSettings.individualBudgetsCheckbox') }}</span>
        </label>

        <template v-if="individualBudgets">
          <p class="text-neutral">{{ $t('groupSettings.maxBudgetDescription') }}</p>
          <label class="mx-1">
            <input type="checkbox" :checked="hasMaxBudget" @change="hasMaxBudget = !hasMaxBudget" />
            <span class="ml-2">{{ $t('groupSettings.hasMaxBudget') }}</span>
          </label>
          <label v-if="hasMaxBudget" class="input input-bordered flex items-center gap-4">
            <input class="w-full" type="number" v-model="maxBudget" :min="1" placeholder="10" />
            <span>€</span>
          </label>
        </template>
      </div>
    </details>
  </div>
</template>
