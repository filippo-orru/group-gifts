<script lang="ts" setup>
const props = defineProps<{
  groupId: string;
  /** 'prompt' is a dismissible card that disappears once an email is set, 'settings' is always shown */
  mode: 'prompt' | 'settings';
}>();

const { locale } = useI18n();
const groupsStore = useGroupsStore();
const group = await groupsStore.getGroup(props.groupId);

const email = ref(group.value.me.email ?? '');
const state = ref<'idle' | 'saving' | 'saved' | 'error'>('idle');

const dismissKey = `dismissEmailNotifications-${props.groupId}`;
const readDismissed = () => {
  try {
    return localStorage.getItem(dismissKey) === 'true';
  } catch {
    return false;
  }
};
const dismissed = ref(readDismissed());
const dismiss = () => {
  try {
    localStorage.setItem(dismissKey, 'true');
  } catch {
    // Not persisted, the card is still hidden for this session
  }
  dismissed.value = true;
};

const visible = computed(() => props.mode === 'settings' ||
  (!dismissed.value && (!group.value.me.email || state.value === 'saved')));

const changed = computed(() => email.value.trim().toLowerCase() !== (group.value.me.email ?? ''));

const save = async (newEmail: string | null) => {
  state.value = 'saving';
  try {
    await groupsStore.updateMyEmail(props.groupId, { email: newEmail, locale: locale.value });
    email.value = group.value.me.email ?? '';
    state.value = newEmail ? 'saved' : 'idle';
  } catch {
    state.value = 'error';
  }
};
</script>

<template>
  <Transition name="slide-fade">
    <div v-if="visible" class="w-full flex flex-col gap-2"
      :class="{ 'mb-3 px-5 py-4 rounded-lg border-2 border-accent/60 bg-accent/10': mode === 'prompt' }">
      <div class="flex items-start gap-3">
        <i class="las la-envelope text-2xl shrink-0" v-if="mode === 'prompt'"></i>
        <div class="flex flex-col gap-1">
          <h1 :class="mode === 'prompt' ? 'font-bold' : 'text-lg'">{{ $t('notifications.email.title') }}</h1>
          <p class="text-neutral">{{ $t('notifications.email.description') }}</p>
        </div>
        <button v-if="mode === 'prompt'" class="ml-auto btn btn-sm btn-circle btn-ghost"
          :aria-label="$t('notifications.email.dismiss')" @click="dismiss">✕</button>
      </div>

      <p v-if="state === 'saved'" class="text-green-800 flex items-center gap-2">
        <i class="las la-check text-xl"></i>
        <i18n-t keypath="notifications.email.saved" tag="span"><b>{{ group.me.email }}</b></i18n-t>
      </p>
      <p v-else-if="mode === 'settings' && group.me.email" class="flex items-center gap-2">
        <i class="las la-bell text-xl"></i>
        <i18n-t keypath="notifications.email.enabled" tag="span"><b>{{ group.me.email }}</b></i18n-t>
      </p>

      <form v-if="mode === 'settings' || state !== 'saved'" class="flex flex-wrap gap-2"
        @submit.prevent="save(email)">
        <input class="input input-bordered grow min-w-0" type="email" required autocomplete="email"
          v-model="email" :placeholder="$t('notifications.email.placeholder')" />
        <button class="btn relative" :class="{ 'btn-primary': changed }" type="submit"
          :disabled="state === 'saving' || !changed">
          <span :class="{ 'invisible': state === 'saving' }">
            {{ group.me.email ? $t('notifications.email.save') : $t('notifications.email.enable') }}
          </span>
          <span v-if="state === 'saving'" class="absolute loading loading-spinner"></span>
        </button>
        <button v-if="mode === 'settings' && group.me.email" class="btn" type="button"
          :disabled="state === 'saving'" @click="save(null)">
          <i class="las la-bell-slash text-xl"></i>
          {{ $t('notifications.email.disable') }}
        </button>
      </form>

      <p v-if="state === 'error'" class="text-red-800 flex items-center gap-2">
        <i class="las la-exclamation-circle text-xl"></i>
        {{ $t('notifications.email.error') }}
      </p>
    </div>
  </Transition>
</template>
