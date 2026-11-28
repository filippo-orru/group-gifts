<script lang="ts" setup>
import type { Exclusion } from '~/utils/assignment';

const router = useRouter();
const groupId = router.currentRoute.value.params.groupId as string;

const groupsStore = useGroupsStore();
const group = await groupsStore.getGroup(groupId);

const groupName = ref(group.value.name);
const nameChanged = computed(() => groupName.value !== group.value.name);

const hasMaxBudget = ref(!!(group.value.maxBudget));
const maxBudget = ref(group.value.maxBudget || 10);
const budgetChanged = computed(() =>
  (hasMaxBudget.value ? maxBudget.value : null) !== group.value.maxBudget
);

const secretMode = ref(group.value.secretMode);
const secretModeChanged = computed(() => secretMode.value !== group.value.secretMode);

const fixedBudget = ref(group.value.fixedBudget);
const changedFixedBudget = computed(() => fixedBudget.value !== group.value.fixedBudget);

const hasChanges = computed(() =>
  nameChanged.value || changedFixedBudget.value || budgetChanged.value || secretModeChanged.value
);
const savingInProgress = ref(false);
const saveAll = async () => {
  savingInProgress.value = true;
  try {
    await groupsStore.updateGroup(groupId, {
      fixedBudget: fixedBudget.value,
      name: groupName.value,
      maxBudget: hasMaxBudget.value ? maxBudget.value : null,
      secretMode: secretMode.value,
    });
  } finally {
    savingInProgress.value = false;
  }
};

const allMembers = computed(() =>
  [group.value.me, ...group.value.members].map((m) => ({ key: m.id, name: m.name }))
);
const exclusions = ref<Exclusion[]>([...group.value.exclusions]);
const exclusionsEditor = ref<{ isImpossible: boolean } | null>(null);

type RedrawState = 'initial' | 'confirm' | 'loading' | 'done' | 'error';
const redrawState = ref<RedrawState>('initial');
const redraw = async () => {
  redrawState.value = 'loading';
  try {
    await groupsStore.updateAssignment(groupId, { exclusions: exclusions.value });
    redrawState.value = 'done';
  } catch (e) {
    redrawState.value = 'error';
  }
};
</script>

<template>
  <div class="h-dvh w-full flex flex-col">
    <NavBar :title="$t('groupSettings.title')" :href="`/groups/${groupId}`">
    </NavBar>

    <GenericPanel :disablePadding="true">
      <div class="grow overflow-y-scroll flex flex-col gap-5 py-4 px-5">
        <p class="text-neutral">
          {{ $t('groupSettings.description') }}
        </p>

        <div class="form-control w-full">
          <h1 class="text-lg mb-2">{{ $t('newGroup.groupName') }}</h1>
          <input class="input input-bordered" v-model="groupName" required
            :placeholder="$t('newGroup.groupNamePlaceholder', { year: new Date().getFullYear() })" />
        </div>

        <div class="form-control w-full">
          <h1 class="text-lg mb-2">{{ $t('groupSettings.secretMode') }}</h1>
          <p class="text-neutral mb-2">{{ $t('groupSettings.secretModeDescription') }}</p>

          <label class="mx-1">
            <input type="checkbox" :checked="!!secretMode" @change="secretMode = !secretMode" />
            <span class="ml-2">{{ $t('groupSettings.secretModeCheckbox') }}</span>
          </label>
        </div>

        <BudgetSettings v-model:fixedBudget="fixedBudget" v-model:hasMaxBudget="hasMaxBudget"
          v-model:maxBudget="maxBudget" />

        <button class="btn relative" :class="{ 'btn-primary': hasChanges }" @click="saveAll">
          <span :class="{ 'invisible': savingInProgress }">{{ $t('groupSettings.save') }}</span>
          <span v-if="savingInProgress" class="absolute loading loading-spinner"></span>
        </button>

        <div class="divider my-0"></div>

        <div class="form-control w-full">
          <h1 class="text-lg mb-2">{{ $t('groupSettings.assignmentTitle') }}</h1>
          <p class="text-neutral mb-2">{{ $t('groupSettings.assignmentDescription') }}</p>
          <ExclusionsEditor ref="exclusionsEditor" v-model="exclusions" :members="allMembers" />
        </div>

        <div v-if="redrawState === 'confirm'" class="alert flex flex-col items-stretch gap-3 text-start">
          <p>{{ $t('groupSettings.redrawConfirm') }}</p>
          <div class="flex justify-end gap-2">
            <button class="btn" @click="redrawState = 'initial'">{{ $t('groupSettings.cancel') }}</button>
            <button class="btn btn-primary" @click="redraw">{{ $t('groupSettings.redrawConfirmButton') }}</button>
          </div>
        </div>
        <button v-else class="btn relative" :disabled="exclusionsEditor?.isImpossible || redrawState === 'loading'"
          @click="redrawState = 'confirm'">
          <span class="flex items-center gap-2" :class="{ 'invisible': redrawState === 'loading' }">
            <i class="las la-random text-xl"></i>
            {{ $t('groupSettings.redraw') }}
          </span>
          <span v-if="redrawState === 'loading'" class="absolute loading loading-spinner"></span>
        </button>
        <p v-if="redrawState === 'done'" class="text-neutral text-center">{{ $t('groupSettings.redrawDone') }}</p>
        <p v-if="redrawState === 'error'" class="text-error text-center">{{ $t('groupSettings.redrawError') }}</p>

        <div class="divider my-0"></div>

        <EmailNotifications :group-id="groupId" mode="settings" />
      </div>
    </GenericPanel>
  </div>
</template>

<style></style>
