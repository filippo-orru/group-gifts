<script lang="ts" setup>
const props = defineProps<{
  group: Group,
  member: GroupMember,
}>();

const groupsStore = useGroupsStore();
const route = useRoute();

const section = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);
onMounted(() => {
  if (route.hash !== '#questions') return;
  section.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  input.value?.focus({ preventScroll: true });
});

const questionInput = ref('');
const state = ref<'initial' | 'sending' | 'error'>('initial');

const ask = async () => {
  const question = questionInput.value.trim();
  if (!question || !props.member.hasEmailNotifications || state.value === 'sending') return;

  state.value = 'sending';
  try {
    await groupsStore.askQuestion(props.group.id, props.member.id, { question });
    questionInput.value = '';
    state.value = 'initial';
  } catch (e) {
    state.value = 'error';
  }
};
</script>

<template>
  <div ref="section" id="questions" class="flex flex-col gap-3 mb-4">
    <h1 class="text-2xl mt-3">{{ $t('questions.title', [member.name.capitalize()]) }}</h1>
    <p class="text-neutral">{{ $t('questions.description', [member.name.capitalize()]) }}</p>

    <div v-for="question in member.questions" :key="question.id" class="px-4 py-3 rounded-lg bg-base-200">
      <div class="flex items-start gap-2">
        <i class="las la-question-circle text-xl"></i>
        <span class="font-bold">{{ question.question }}</span>
      </div>
      <div class="flex items-start gap-2 mt-1">
        <i class="las la-reply text-xl"></i>
        <span v-if="question.answer"><Urlify :text="question.answer" /></span>
        <span v-else class="text-neutral italic">{{ $t('questions.notAnsweredYet', [member.name.capitalize()]) }}</span>
      </div>
    </div>

    <form class="flex gap-2" @submit.prevent="ask">
      <input ref="input" class="input input-bordered grow min-w-0" v-model="questionInput" :placeholder="$t('questions.placeholder')"
        :disabled="!member.hasEmailNotifications" />
      <button class="btn btn-primary relative shrink-0" type="submit" :disabled="!member.hasEmailNotifications || !questionInput.trim()">
        <span class="flex items-center gap-2" :class="{ 'invisible': state === 'sending' }">
          <i class="las la-user-secret text-xl"></i>
          {{ $t('questions.ask') }}
        </span>
        <span v-if="state === 'sending'" class="absolute loading loading-spinner"></span>
      </button>
    </form>
    <p v-if="!member.hasEmailNotifications" class="text-neutral text-sm flex items-center gap-2">
      <i class="las la-bell-slash text-lg"></i>
      {{ $t(member.joined ? 'questions.noEmailNotifications' : 'questions.notJoinedYet', [member.name.capitalize()]) }}
    </p>
    <p v-else class="text-neutral text-sm flex items-center gap-2">
      <i class="las la-user-secret text-lg"></i>
      {{ $t('questions.anonymousInfo', [member.name.capitalize()]) }}
    </p>
    <p v-if="state === 'error'" class="text-error">{{ $t('questions.error') }}</p>
  </div>
</template>
