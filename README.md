![Banner image for 'group gifts'](./_readme/banner.png)

Group gifts makes Christmas in a large friend group stress-free! 

It works like this:

1. Create a group and invite all your friends or family members
2. Write your wishlist and set your budget for everyone
3. Chat about other people's wishes
4. Everyone only buys gifts for the person they were assigned to

## 👉🏻 Try it out now at [gifts.filippo-orru.com](https://gifts.filippo-orru.com)

![Screenshot of wishlist](./_readme/wishlist.png)
*Write your wishlist. Your friends can see it and get you exactly what you wished for.*

![Screenshot of chat](./_readme/chat-gifts.png)
*Use the **chat** to coordinate and then enter the gifts and their price.*

![Screenshot of balance](./_readme/balance.png)
*After Christmas is over, check the **balance** page to see who owes and who gets money.*

## Features

- **No accounts**: share one invite link, and each friend just picks who they are
- **Secret chats**: every member has a group chat they can't see, so the others can plan surprises
- **Bought markers**: others can tick off wishes as bought, without the wisher ever seeing it
- **Anonymous questions**: not sure about a wish? Ask the wisher anonymously, nobody can see who asked
- **Random assignment with exclusions**: everyone is randomly assigned one person, and couples or whole families can be kept from drawing each other
- **Next year**: continue a group for next year with the same members and settings. Everyone is added automatically, and nobody gets the same person again if possible
- **Target budget**: everyone gets gifts worth about the same amount, and the person responsible decides whether to go over
- **Advanced budgeting**: optionally let everyone set individual (and flexible, or capped) budgets, then see on the **balance** page who owes money to whom
- **Secret mode**: members only see who they buy for, not who buys for everyone else
- **Email notifications** when the person you buy for edits their wishlist, when someone asks you a question or answers yours, plus a digest of new chat messages
- Available in **English** and **German**

## Email notifications

Members can enter their email address in a group to get notified when the person they buy gifts for edits their wishlist, when someone asks them a question or answers theirs, plus a periodic digest of new chat messages. Configure SMTP via `NUXT_EMAIL_*` env vars (see [`.env.example`](./.env.example)); emails are disabled while `NUXT_EMAIL_SMTP_HOST` is empty.

## Tech stack

- [Nuxt 3](https://nuxt.com) with Vue 3, Pinia and `@nuxtjs/i18n`
- Tailwind CSS & daisyUI
- MongoDB via `nuxt-mongoose`
- Nodemailer (SMTP) for email notifications

## Development

```sh
pnpm install
pnpm dev     # start the dev server
pnpm test    # run tests (vitest)
pnpm build   # production build
```

The server needs a MongoDB connection (`NUXT_MONGOOSE_URI`). Email notifications need SMTP settings (see [`.env.example`](./.env.example)). See `docker-compose.yml` for a production setup.
