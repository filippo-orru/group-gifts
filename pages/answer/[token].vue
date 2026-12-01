<script lang="ts" setup>
const localePath = useLocalePath();
const router = useRouter();
const token = router.currentRoute.value.params.token as string;

const groupsStore = useGroupsStore();
const failed = ref(false);

onMounted(async () => {
  try {
    const { groupId } = await $fetch<{ groupId: string; }>(`/api/answer/${token}`, { method: 'POST' });
    await groupsStore.getGroups({ force: true });
    router.replace(localePath(`/groups/${groupId}/wishlist#questions`));
  } catch {
    failed.value = true;
  }
});
</script>

<template>
  <div class="bg-base-200 min-h-screen min-w-screen flex items-center justify-center">
    <div v-if="failed" class="modal-box prose">
      <h1 class="text-lg font-bold">{{ $t('join.errorSorry') }}</h1>
      <p>{{ $t('answerLink.error') }}</p>
      <NuxtLink :to="localePath('/')" class="btn mt-4 no-underline">{{ $t('general.close') }}</NuxtLink>
    </div>
    <span v-else class="loading loading-spinner loading-lg"></span>
  </div>
</template>
