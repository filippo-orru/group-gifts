<script setup lang="ts">
import type { CreateGroup } from '~/utils/types';
import type { Exclusion } from '~/utils/assignment';
import { vFocus } from '~/utils/frontend';
import { generateId } from '~/utils/utils';

const localePath = useLocalePath();
const router = useRouter();
const { locale } = useI18n();
const route = useRoute();

const groupsStore = useGroupsStore();

const minimumMembers = 3;

/** When continuing a group, e.g. for next year, its members and settings are copied */
const previousGroupId = typeof route.query.from === 'string' ? route.query.from : null;
const previousGroup = previousGroupId ? (await groupsStore.maybeGetGroup(previousGroupId)).value ?? null : null;

const nextYearsName = (name: string) => name.replace(/\b(20\d\d)\b/, (year) => `${Number(year) + 1}`);
const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const nextYearsDate = (timestamp: number) => {
  const date = new Date(timestamp);
  date.setFullYear(date.getFullYear() + 1);
  return toDateInput(date);
};

type MemberRow = { key: string; name: string; previousId: string | null; focus: boolean };
const newMemberRow = (): MemberRow => ({ key: generateId(), name: '', previousId: null, focus: false });

// Fields
const groupName = ref(previousGroup ? nextYearsName(previousGroup.name) : '');
const email = ref(previousGroup?.me.email ?? '');
const hasMaxBudget: Ref<boolean> = ref(previousGroup?.maxBudget != null);
const maxBudget: Ref<number> = ref(previousGroup?.maxBudget ?? 10);
const secretMode = ref(previousGroup?.secretMode ?? false);
// Default date: this christmas
const date = ref(previousGroup
  ? nextYearsDate(previousGroup.date)
  : toDateInput(new Date(new Date().getFullYear(), 11, 28)));
const fixedBudget: Ref<number | null> = ref(previousGroup ? previousGroup.fixedBudget : 20);
const memberNames = ref<MemberRow[]>(previousGroup
  ? [previousGroup.me, ...previousGroup.members].map((m) => ({ key: m.id, name: m.name, previousId: m.id, focus: false }))
  : Array.from({ length: minimumMembers }, newMemberRow));
const exclusions = ref<Exclusion[]>(previousGroup ? [...previousGroup.exclusions] : []);
const exclusionsEditor = ref<{ isImpossible: boolean } | null>(null);

const addMember = (index: number) => {
    if (memberNames.value[index].name === "") {
        return;
    } else if (index < memberNames.value.length - 1) {
        focusMemberName(index + 1);
    } else {
        memberNames.value.splice(index + 1, 0, newMemberRow());
        focusMemberName(index + 1);
    }
};

const focusMemberName = (index: number) => {
    memberNames.value[index].focus = true;
    nextTick(() => {
        memberNames.value[index].focus = false;
    });
};

const removeMember = (index: number) => {
    if (memberNames.value.length <= minimumMembers) {
        focusMemberName(Math.max(0, index - 1));
    } else {
        memberNames.value.splice(index, 1);
        focusMemberName(index - 1);
    }
};


const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (exclusionsEditor.value?.isImpossible) {
        return;
    }

    submitState.value = { state: "loading" };


    try {
        const indexByKey = new Map(memberNames.value.map((m, index) => [m.key, index]));
        const createGroupBody: CreateGroup = {
            name: groupName.value,
            date: new Date(date.value).getTime(),
            members: memberNames.value.map(m => ({ name: m.name, previousId: m.previousId })),
            exclusions: exclusions.value
                .map((exclusion) => exclusion.filter((key) => indexByKey.has(key)).map((key) => indexByKey.get(key)!))
                .filter((exclusion) => exclusion.length >= 2),
            maxBudget: hasMaxBudget.value ? maxBudget.value : null,
            secretMode: secretMode.value,
            fixedBudget: fixedBudget.value,
            email: email.value,
            locale: locale.value,
            previousGroupId: previousGroup?.id ?? null,
        };
        const group = await groupsStore.createGroup(createGroupBody);

        router.push(localePath(`/groups/${group.id}?invite=true`));
    } catch (e) {
        submitState.value = { state: "error" };
        setTimeout(() => {
            submitState.value = { state: "initial" };
        }, 3000);
    }

};

type SubmitState =
    { state: "initial" }
    | { state: "loading" }
    | { state: "error" };

const submitState = ref<SubmitState>({ state: "initial" });

const onMemberInputKeydown = (event: KeyboardEvent, index: number) => {
    if (event.key === "Enter") {
        event.preventDefault();
        addMember(index);

    } else if (event.key === "Backspace" && memberNames.value[index].name === "") {
        event.preventDefault();
        removeMember(index);
    }
};

</script>

<template>
    <NavBar :title="$t('newGroup.title')" :href="'/'" />

    <form @submit="submit">
        <GenericPanel class="mb-4">
            <div class="flex flex-col gap-6">
                <div v-if="previousGroup" class="flex items-center gap-3 px-3 py-2 rounded-lg bg-base-200">
                    <i class="las la-redo-alt text-xl"></i>
                    <i18n-t keypath="newGroup.previousGroupInfo" tag="span">
                        <b>{{ previousGroup.name }}</b>
                    </i18n-t>
                </div>
                <label class="form-control w-full">
                    <div class="label">{{ $t('newGroup.groupName') }}</div>
                    <input class="input input-bordered" v-model="groupName" required
                        :placeholder="$t('newGroup.groupNamePlaceholder', { year: new Date().getFullYear() })" />
                </label>
                <label class="form-control w-full">
                    <div class="label">{{ $t('newGroup.date') }}</div>
                    <input class="input input-bordered" type="date" v-model="date" />
                </label>
                <label class="form-control w-full">
                    <div class="label">{{ $t('notifications.email.yourEmail') }}</div>
                    <p class="label pt-0 text-neutral">{{ $t('notifications.email.description') }}</p>
                    <input class="input input-bordered" type="email" v-model="email" required autocomplete="email"
                        :placeholder="$t('notifications.email.placeholder')" />
                </label>

                <div class="form-control w-full">
                    <h1 class="text-lg mb-2">{{ $t('groupSettings.secretMode') }}</h1>
                    <p class="text-neutral mb-2">{{ $t('groupSettings.secretModeDescription') }}</p>

                    <button class="btn" :class="{ 'btn-primary': secretMode }" type="button" @click="secretMode = !secretMode">
                        <i class="las" :class="{ 'la-check': secretMode, 'la-times': !secretMode }"></i>
                        <span>{{ $t('groupSettings.secretMode') }}</span>
                    </button>
                </div>

                <BudgetSettings v-model:fixedBudget="fixedBudget" v-model:hasMaxBudget="hasMaxBudget"
                    v-model:maxBudget="maxBudget" />

                <div>
                    <div class="label">{{ $t('newGroup.members') }}</div>
                    <p class="label pt-0 text-neutral">{{ $t('newGroup.minimumMembers', { count: minimumMembers }) }}
                    </p>
                    <div class="flex flex-col gap-4">
                        <div class="flex gap-2" v-for="(member, index) in memberNames" :key="member.key">
                            <label class="input input-bordered flex items-center gap-2 grow group" v-focus="member.focus"
                                aria-autocomplete="none">
                                <input class="grow peer" :placeholder="index == 0 ? $t('general.you') : $t('general.name')"
                                    v-model="memberNames[index].name" required autocomplete="off"
                                    @keydown="(e: KeyboardEvent) => onMemberInputKeydown(e, index)" />

                                <div v-if="index >= minimumMembers" class="p-1 h-full transition-all opacity-0 
                                    group-hover:opacity-100 peer-focus:opacity-100 focus-within:opacity-100">
                                    <button v-if="index > 0" type="button" class="h-full aspect-square btn btn-ghost min-h-0 p-0
                                        border border-base-300" @click="removeMember(index)"> - </button>
                                </div>
                            </label>
                        </div>

                        <label class="input input-bordered border-dashed flex items-center gap-2">
                            <span class="opacity-50">+</span>
                            <input class="grow" readonly :placeholder="$t('newGroup.addMember')"
                                @focus="addMember(memberNames.length - 1)" />
                        </label>
                    </div>
                </div>

                <div class="form-control w-full">
                    <h1 class="text-lg mb-2">{{ $t('newGroup.exclusionsTitle') }}</h1>
                    <p class="text-neutral mb-2">{{ $t('newGroup.exclusionsDescription') }}</p>
                    <ExclusionsEditor ref="exclusionsEditor" v-model="exclusions" :members="memberNames" />
                </div>
            </div>
        </GenericPanel>

        <div class="pt-24"></div>

        <AppFooter>
            <div class="ml-auto flex items-center gap-4">
                <span v-if="submitState.state === 'error'" class="text-error">{{ $t('newGroup.error') }}</span>
                <button class="btn btn-primary" type="submit">
                    <i class="las la-arrow-right text-lg"></i>
                    {{ $t('newGroup.createGroup') }}
                </button>
            </div>
        </AppFooter>
    </form>

    <Transition name="fade">
        <div v-if="submitState.state === 'loading'"
            class="fixed inset-0 flex items-center justify-center bg-base-300 bg-opacity-70 pointer-events-auto">
            <span class="text-lg font-bold flex flex-col gap-4 items-center">
                <span class="loading loading-spinner loading-lg"></span>
                {{ $t('newGroup.creatingGroup') }}
            </span>
        </div>
    </Transition>
</template>
