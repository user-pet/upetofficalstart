// user.pet Terms of Service: one versioned source for the Terms page, the
// sign-up checkbox and the "please accept" popup.
//
// To update: edit the sections, add a line to CHANGES, and set TERMS_VERSION to
// today's date. Everyone signed in is then asked to accept the new version.

export const TERMS_VERSION = '2026-11-17';
export const TERMS_UPDATED = '17 November 2026';

// Newest first. Shown on the Terms page and in the popup when terms change.
export const CHANGES = [
  ['17 November 2026', 'First version of the Terms of Service.'],
];

// The short version, shown in the popup. The full sections below are what count.
export const SUMMARY = [
  'You need to be at least 13 to use user.pet, and you are responsible for your account and your page.',
  'Your page is yours: you keep your content, and you give us permission to host and show it.',
  'No illegal content, harassment, hate, scams, impersonation, malware, or sexual content involving minors. Ever.',
  'We can hide, restrict or remove pages and accounts that break these terms.',
  'user.pet is free and provided as is. We will tell you when these terms change.',
];

export const SECTIONS = [
  {
    id: 'agreement',
    title: 'Agreeing to these terms',
    body: [
      'These Terms of Service ("terms") are an agreement between you and user.pet ("user.pet", "we", "us"). They cover the website at user.pet, every name.user.pet address, the dashboard, the editor, our Discord bot, and anything else we run under the user.pet name (together, "the service").',
      'By creating an account, signing in, or using the service, you agree to these terms and to our Privacy Policy. If you do not agree, do not use the service. If you use user.pet on behalf of a group or organisation, you confirm you are allowed to accept these terms for them.',
      'We keep these terms in plain words on purpose. Headings are there to help you find things; the text under them is what counts.',
    ],
  },
  {
    id: 'eligibility',
    title: 'Who can use user.pet',
    body: [
      'You must be at least 13 years old to create an account. If you are under the age of digital consent where you live, or under 18, you need permission from a parent or guardian, and they agree to these terms for you.',
      'You cannot use the service if we have banned you before, if you are barred from receiving services under the laws that apply to you, or if using it would break the law where you are.',
      'Some features may need you to be 18 or older. Where they do, we will say so, and you must not use them if you are younger.',
    ],
  },
  {
    id: 'accounts',
    title: 'Your account',
    body: [
      'Accounts are invite-only while user.pet is growing. An invite is for the person it was sent to: do not share, sell or trade invites or accounts.',
      'Keep your login details safe and do not share your password. You are responsible for everything that happens under your account. If you think someone else has access to it, reset your password straight away and tell us.',
      'One person, one account, unless we have said otherwise. Do not create accounts to get around a restriction, a ban, or a limit.',
      'Give us a real email address you can reach. We use it to sign you in, reset your password, and send messages about your account and these terms.',
    ],
  },
  {
    id: 'usernames',
    title: 'Usernames and addresses',
    body: [
      'Your username gives you an address at user.pet/yourname and, for names that work as one, yourname.user.pet. Names with dots or underscores can turn on a hyphen version. These addresses let people find your page; they are not property you own or can sell.',
      'Do not claim names to impersonate someone, to mislead people, to hold them for sale, or that are offensive. We reserve some names for the site itself and for official accounts.',
      'We may change, reclaim or release a username or address if it breaks these terms, causes confusion with a real person, brand or organisation, is part of a legal complaint, or belongs to an account that has been inactive for a long time. Where it is reasonable, we will tell you first.',
      'If you link your address to another service, such as showing yourname.user.pet on your Discord profile, that service\'s own rules apply there too. We only serve the code you saved on your own page, and you can remove it at any time.',
    ],
  },
  {
    id: 'your-content',
    title: 'Your content',
    body: [
      'Your content is everything you add to user.pet: your name and bio, links, pictures, banners, backgrounds, videos, music, lyrics, fonts, pages, tiles, games, dates, projects and settings.',
      'You keep ownership of your content. To run the service, you give us a worldwide, non-exclusive, royalty-free licence to host, store, copy, resize, convert, display and share your content, and to make previews of it (for example the card shown when your link is shared, or a picture on the Explore page). This licence only lasts as long as your content is on user.pet, plus the short time it takes to remove it from backups and caches.',
      'You promise that you have the rights to everything you upload or link, including music, pictures, videos and fonts, and that showing it on user.pet does not break anyone else\'s rights or any law.',
      'Your page is public unless you add a password. Anything you put on a public page can be seen, saved and shared by anyone, including search engines unless you turn that off in Share settings.',
      'Back up anything important. We work hard to keep your content safe, but we cannot promise that nothing will ever be lost.',
    ],
  },
  {
    id: 'rules',
    title: 'Rules for using user.pet',
    body: [
      'Do not use user.pet to post, link to or do any of the following:',
      [
        'Anything illegal, or that helps someone break the law.',
        'Sexual content involving anyone under 18, in any form. We report this to the authorities.',
        'Sexual or graphic content without a content warning or age gate where we offer one, or in places where it is not allowed.',
        'Harassment, bullying, threats, or encouraging anyone to harm themselves or others.',
        'Hate based on race, ethnicity, religion, disability, sex, gender identity, sexual orientation or similar characteristics.',
        'Sharing someone\'s private information (doxxing), or intimate images of someone without their consent.',
        'Pretending to be another person, brand or organisation in a way that misleads people, including fake staff or "official" pages.',
        'Scams, phishing, fake giveaways, pyramid schemes, or pages that collect passwords, payment details or personal data under false pretences.',
        'Malware, viruses, cryptominers, or links to them.',
        'Spam, mass-created pages, or links that hide where they really go.',
        'Content that infringes copyright, trademarks or other rights, including music you do not have the rights to share.',
        'Selling or promoting illegal goods, weapons, drugs, or anything we tell you is not allowed.',
      ],
      'Do not interfere with the service: no attacking, overloading, scraping in bulk, reverse engineering our protections, testing our security without permission, getting around rate limits, or accessing accounts or data that are not yours.',
      'If you find a security problem, tell us privately through the Help Centre instead of using it. We are grateful for reports made in good faith.',
    ],
  },
  {
    id: 'features',
    title: 'Features and outside services',
    body: [
      'user.pet lets you show things from other services, such as Discord, TikTok, Spotify and other music players, YouTube, Steam game covers and links to any website. Those services are run by other companies, their own terms apply, and we are not responsible for them or for what they show.',
      'Game names and covers belong to their owners and are shown only to label the games you play. Links on pages go to sites we do not control; visit them at your own risk.',
      'When you connect another account (for example Discord), you allow us to read the details we ask for, such as your public name, picture, banner and badges, to show them on your page. You can disconnect at any time.',
      'Shops, donations and payments are not available on user.pet right now. If we add paid features later, they will come with their own terms, and we will never take card details ourselves.',
    ],
  },
  {
    id: 'moderation',
    title: 'Moderation and reports',
    body: [
      'Anyone can report a page from the report button on it or through the Help Centre. Our team looks at reports and may also find problems on its own.',
      'If content or an account breaks these terms or the law, or puts people or user.pet at risk, we may remove content, hide a page, restrict features, remove badges, reclaim a username, or suspend or close an account. We can do this without warning where we need to act quickly, for example for illegal content or safety risks.',
      'We keep a record of moderation actions. If you think we made a mistake, contact us through the Help Centre and we will take another look.',
      'Badges are given by the team to recognise people, roles and contributions. They are not something you are owed, and we can change or remove them.',
    ],
  },
  {
    id: 'copyright',
    title: 'Copyright complaints',
    body: [
      'If you believe something on user.pet infringes your copyright or other rights, send us a notice through the Help Centre. Include who you are, what work is affected, the exact address of the content on user.pet, a statement that you believe in good faith the use is not allowed, and a statement that your notice is accurate and that you own the rights or are allowed to act for the owner.',
      'We may remove or restrict the content and tell the person who posted it, who can respond if they think it was a mistake. We close the accounts of people who repeatedly infringe.',
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy',
    body: [
      'Our Privacy Policy explains what we collect, such as your account details, your page, and visit and click counts, and how we use and protect it. By using user.pet you agree we can handle your information as it describes.',
      'Visit counts and analytics are there to show you how your page is doing. You can opt out of site analytics on the Privacy page.',
    ],
  },
  {
    id: 'service',
    title: 'Changes to the service',
    body: [
      'user.pet is growing and changes often. We may add, change or remove features, limits or designs at any time. We try to keep your page looking the way you set it up, but we cannot promise every feature will stay.',
      'The service is free. We may offer optional paid features in the future; nothing you already have for free will be taken away to make you pay for it without notice.',
      'We aim to keep user.pet running all the time, but it may be slow, unavailable or have bugs, for example during updates or problems with our hosting providers.',
    ],
  },
  {
    id: 'ending',
    title: 'Leaving, or being asked to leave',
    body: [
      'You can stop using user.pet at any time. You can delete your account from Settings; this removes your page and account, apart from records we must keep for legal, safety or security reasons.',
      'We may suspend or close your account if you break these terms, if we have to by law, if your account puts others at risk, or if the service is shut down. Where it is reasonable, we will tell you why and give you a chance to save your content.',
      'Parts of these terms that by their nature should last after your account ends (such as ownership, disclaimers and limits of liability) keep applying.',
    ],
  },
  {
    id: 'disclaimers',
    title: 'Disclaimers',
    body: [
      'user.pet is provided "as is" and "as available". As far as the law allows, we make no promises that it will be uninterrupted, error-free, secure, or fit for any particular purpose, or about the content people post or link to.',
      'Nothing in these terms takes away rights you have as a consumer that cannot be taken away by law.',
    ],
  },
  {
    id: 'liability',
    title: 'Limits of our responsibility',
    body: [
      'As far as the law allows, user.pet and the people who run it are not responsible for indirect or unexpected losses, lost profits, lost data, or damage to reputation that come from using or not being able to use the service, or from content posted by others.',
      'Because the service is free, as far as the law allows our total responsibility to you for anything relating to the service is limited to £50.',
      'Nothing in these terms limits responsibility for death or personal injury caused by negligence, for fraud, or for anything else that cannot be limited by law.',
      'If you break these terms or the law while using user.pet, and that causes claims against us, you agree to cover the reasonable costs of dealing with them.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: [
      'We will update these terms as user.pet grows. Each version has a date at the top, and the list of changes on this page says what is different.',
      'When we make changes, we will ask you to accept the new version the next time you use user.pet while signed in. If you do not agree, you can stop using the service and delete your account. If you keep using it after accepting, the new terms apply.',
    ],
  },
  {
    id: 'law',
    title: 'Law and contact',
    body: [
      'These terms are governed by the laws of England and Wales. Disputes go to the courts of England and Wales, unless the law where you live gives you the right to bring them in your own courts.',
      'If any part of these terms cannot be enforced, the rest still applies. If we do not enforce part of these terms straight away, we can still do so later.',
      'Questions, reports and complaints go through the Help Centre at help.user.pet, or ask the team in our Discord server.',
    ],
  },
];
