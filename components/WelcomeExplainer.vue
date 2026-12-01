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
  <details :open="open" @toggle="onToggle"
    class="group relative mb-3 overflow-hidden rounded-2xl shadow-lg bg-gradient-to-br from-primary to-secondary text-primary-content">
    <!-- Decoration -->
    <i class="las la-snowflake pointer-events-none absolute -top-6 -right-6 text-[9rem] opacity-10 rotate-12"></i>
    <i class="las la-snowflake pointer-events-none absolute top-16 right-24 text-4xl opacity-15"></i>
    <i class="las la-star pointer-events-none absolute bottom-6 -left-4 text-7xl opacity-10 -rotate-12"></i>

    <summary
      class="relative flex items-center gap-4 px-5 py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
      <div class="shrink-0 w-12 h-12 rounded-full bg-white/15 ring-2 ring-white/30 flex items-center justify-center">
        <i class="las la-gift text-3xl"></i>
      </div>
      <div class="grow flex flex-col">
        <span class="text-xl font-bold leading-tight">{{ $t('welcome.title', [group.me.name.capitalize()]) }}</span>
        <span class="text-sm opacity-80">{{ $t('welcome.subtitle', [group.name]) }}</span>
      </div>
      <div class="shrink-0 w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
        <i class="las la-angle-down text-lg transition-transform duration-300 group-open:rotate-180"></i>
      </div>
    </summary>

    <ol class="relative grid gap-3 px-4 pb-4" :class="{ 'sm:grid-cols-2': recipient }">
      <li class="flex flex-col gap-3 rounded-xl bg-base-100 text-base-content p-4 shadow">
        <div class="flex items-center gap-3">
          <span class="shrink-0 w-8 h-8 rounded-full bg-accent text-accent-content font-bold flex items-center justify-center">1</span>
          <h2 class="font-bold">{{ $t('welcome.wishlistTitle') }}</h2>
        </div>
        <p class="grow text-base-content/80">{{ $t('welcome.wishlist') }}</p>
        <NuxtLinkLocale :to="`/groups/${group.id}/wishlist`" class="btn btn-sm btn-primary self-start">
          <i class="las la-pen text-lg"></i>
          {{ $t('welcome.wishlistCta') }}
        </NuxtLinkLocale>
      </li>

      <li v-if="recipient" class="flex flex-col gap-3 rounded-xl bg-base-100 text-base-content p-4 shadow">
        <div class="flex items-center gap-3">
          <span class="shrink-0 w-8 h-8 rounded-full bg-accent text-accent-content font-bold flex items-center justify-center">2</span>
          <h2 class="font-bold">{{ $t('welcome.responsibleTitle') }}</h2>
        </div>
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span class="text-2xl font-bold text-primary">{{ recipient.name.capitalize() }}</span>
          <span class="badge badge-outline h-auto gap-1 py-1 whitespace-nowrap text-neutral">
            <i class="las la-calendar text-base"></i>
            {{ $t('welcome.dueDate', [giftDate, timeUntilGiftDate]) }}
          </span>
        </div>
        <div v-if="recipient.hasEmailNotifications"
          class="flex items-start gap-2 rounded-lg border border-dashed border-accent bg-accent/10 px-3 py-2 text-sm">
          <i class="las la-user-secret text-xl shrink-0"></i>
          <span>{{ $t('welcome.question', [recipient.name.capitalize()]) }}</span>
        </div>
        <div class="mt-auto flex flex-wrap gap-2">
          <NuxtLinkLocale v-if="recipient.hasEmailNotifications"
            :to="`/groups/${group.id}/members/${recipient.id}/gifts#questions`" class="btn btn-sm btn-primary">
            <i class="las la-question-circle text-lg"></i>
            {{ $t('welcome.questionCta', [recipient.name.capitalize()]) }}
          </NuxtLinkLocale>
          <NuxtLinkLocale :to="`/groups/${group.id}/members/${recipient.id}/gifts#wishlist`"
            class="btn btn-sm btn-primary" :class="{ 'btn-outline': recipient.hasEmailNotifications }">
            <i class="las la-list text-lg"></i>
            {{ $t('welcome.recipientWishlistCta', [recipient.name.capitalize()]) }}
          </NuxtLinkLocale>
        </div>
      </li>
    </ol>
  </details>
</template>
