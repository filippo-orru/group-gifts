<script lang="ts" setup>
const props = defineProps<{
  group: Group,
}>();

const groupsStore = useGroupsStore();
const route = useRoute();

const section = ref<HTMLElement | null>(null);
onMounted(() => {
  if (route.hash !== '#questions') return;
  section.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

const sortedQuestions = computed(() => [
  ...props.group.me.questions.filter((q) => !q.answer),
  ...props.group.me.questions.filter((q) => q.answer),
]);

const drafts = ref<Record<string, string>>({});
const draftOf = (question: Question) => drafts.value[question.id] ?? question.answer ?? '';
const isChanged = (question: Question) => draftOf(question).trim() !== (question.answer ?? '');

const savingId = ref<string | null>(null);
const errorId = ref<string | null>(null);

const answer = async (question: Question) => {
  if (!isChanged(question) || savingId.value) return;

  savingId.value = question.id;
  errorId.value = null;
  try {
    await groupsStore.answerQuestion(props.group.id, question.id, { answer: draftOf(question) });
    delete drafts.value[question.id];
  } catch (e) {
    errorId.value = question.id;
  }
  savingId.value = null;
};
</script>

<template>
  <div v-if="sortedQuestions.length > 0" ref="section" id="questions" class="flex flex-col gap-3">
    <div class="p-2">
      <h1 class="text-2xl font-bold">{{ $t('questions.myTitle') }}</h1>
      <p class="text-neutral">{{ $t('questions.myDescription') }}</p>
    </div>

    <form v-for="question in sortedQuestions" :key="question.id" class="px-4 py-3 rounded-lg bg-base-200 flex flex-col gap-2"
      @submit.prevent="answer(question)">
      <div class="flex items-start gap-2">
        <i class="las la-question-circle text-xl"></i>
        <span class="font-bold">{{ question.question }}</span>
      </div>
      <div class="flex gap-2">
        <input class="input input-bordered grow" :value="draftOf(question)"
          @input="drafts[question.id] = ($event.target as HTMLInputElement).value"
          :placeholder="$t('questions.answerPlaceholder')" />
        <button class="btn relative" :class="{ 'btn-primary': isChanged(question) }" type="submit"
          :disabled="!isChanged(question)">
          <span :class="{ 'invisible': savingId === question.id }">{{ $t('questions.answer') }}</span>
          <span v-if="savingId === question.id" class="absolute loading loading-spinner"></span>
        </button>
      </div>
      <p v-if="errorId === question.id" class="text-error">{{ $t('questions.error') }}</p>
    </form>
  </div>
</template>
