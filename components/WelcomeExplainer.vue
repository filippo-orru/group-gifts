<script lang="ts" setup>
const props = defineProps<{
  group: Group;
}>();

const { locale } = useI18n();

const recipient = computed(() =>
  props.group.members.find(m => m.responsibleMemberId === props.group.me.id) ?? null);

const giftDate = computed(() =>
  new Date(props.group.date).toLocaleDateString(locale.value, { day: 'numeric', month: 'long' }));

const timeUntilGiftDate = computed(() => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfGiftDay = new Date(props.group.date);
  startOfGiftDay.setHours(0, 0, 0, 0);
  const days = Math.round((startOfGiftDay.getTime() - startOfToday.getTime()) / (24 * 60 * 60 * 1000));

  const format = new Intl.RelativeTimeFormat(locale.value, { numeric: 'auto' });
  return days >= 14 ? format.format(Math.round(days / 7), 'week') : format.format(days, 'day');
});

const collapsedKey = `collapseWelcome-${props.group.id}`;
const readCollapsed = () => {
  try {
    return localStorage.getItem(collapsedKey) === 'true';
  } catch {
    return false;
  }
};
const open = ref(!readCollapsed());
const onToggle = (event: Event) => {
  open.value = (event.target as HTMLDetailsElement).open;
  try {
    localStorage.setItem(collapsedKey, String(!open.value));
  } catch {
    // Not persisted, the section keeps its state for this session
  }
};
</script>

<template>
  <details :open="open" @toggle="onToggle" class="group mb-3 rounded-lg bg-base-200">
    <summary class="flex items-center gap-3 px-5 py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
      <i class="las la-hand-sparkles text-2xl"></i>
      <span class="grow font-bold">{{ $t('welcome.title') }}</span>
      <i class="las la-angle-down text-xl transition-transform group-open:rotate-180"></i>
    </summary>

    <ol class="flex flex-col gap-4 px-5 pb-4">
      <li class="flex items-start gap-3">
        <span class="badge badge-accent shrink-0 mt-0.5">1</span>
        <div class="flex flex-col gap-2 items-start">
          <span>{{ $t('welcome.wishlist') }}</span>
          <NuxtLinkLocale :to="`/groups/${group.id}/wishlist`" class="btn btn-sm btn-outline">
            <i class="las la-gift text-lg"></i>
            {{ $t('welcome.wishlistCta') }}
          </NuxtLinkLocale>
        </div>
      </li>
      <li v-if="recipient" class="flex items-start gap-3">
        <span class="badge badge-accent shrink-0 mt-0.5">2</span>
        <div class="flex flex-col gap-2 items-start">
          <i18n-t keypath="welcome.responsible" tag="span">
            <b>{{ recipient.name.capitalize() }}</b>
            <b>{{ giftDate }}</b>
            <span>{{ timeUntilGiftDate }}</span>
          </i18n-t>
          <span class="text-neutral">{{ $t('welcome.question', [recipient.name.capitalize()]) }}</span>
          <NuxtLinkLocale :to="`/groups/${group.id}/members/${recipient.id}/gifts#questions`"
            class="btn btn-sm btn-outline">
            <i class="las la-user-secret text-lg"></i>
            {{ $t('welcome.questionCta', [recipient.name.capitalize()]) }}
          </NuxtLinkLocale>
        </div>
      </li>
    </ol>
  </details>
</template>
