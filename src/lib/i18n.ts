export type LanguageCode = 'en' | 'my' | 'hi';

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string; shortLabel: string }[] = [
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'my', label: 'Myanmar (မြန်မာ)', shortLabel: 'MM' },
  { code: 'hi', label: 'India (हिन्दी)', shortLabel: 'IN' },
];

export interface Translations {
  nav: {
    catalog: string;
    documents: string;
    sellerService: string;
    library: string;
    admin: string;
    bag: string;
    signIn: string;
    signOut: string;
    language: string;
    wallet: string;
  };
  hero: {
    kickerPrefix: string;
    headline: string;
    subtitle: string;
    exploreCatalog: string;
    becomeSeller: string;
    openSellerStudio: string;
  };
  catalog: {
    verifiedInventory: string;
    featuredSources: string;
    searchPlaceholder: string;
    allCategory: string;
    allVerification: string;
    verifiedOnly: string;
    unverifiedOnly: string;
    verifiedLabel: string;
    unverifiedLabel: string;
    noMatchesTitle: string;
    noMatchesDesc: string;
    emptyCatalogTitle: string;
    emptyCatalogDesc: string;
    resetFilters: string;
    details: string;
    addToBag: string;
    owned: string;
    ownListing: string;
    docsSuffix: string;
    philosophyKicker: string;
    philosophyTitle: string;
    philosophyDesc: string;
    inspectDocs: string;
    marketplaceKicker: string;
    publishTitle: string;
    publishDesc: string;
    sellerPassLabel: string;
    feature1: string;
    feature2Prefix: string;
    feature3: string;
    goToStudio: string;
    purchaseSellerService: string;
  };
  wallet: {
    kicker: string;
    title: string;
    balanceLabel: string;
    rateNote: string;
    topUpTitle: string;
    transferTo: string;
    accountNumber: string;
    accountName: string;
    amountLabel: string;
    methodLabel: string;
    senderPhoneLabel: string;
    referenceLabel: string;
    submitTopUp: string;
    submitting: string;
    getDepositAccount: string;
    gettingDepositAccount: string;
    verifyAndCredit: string;
    verifyingPayment: string;
    changeAmount: string;
    trxCodeLabel: string;
    trxCodePlaceholder: string;
    historyTitle: string;
    noHistory: string;
  };
  documents: {
    kicker: string;
    title: string;
    subtitle: string;
    empty: string;
    version: string;
    downloadMd: string;
  };
  seller: {
    kicker: string;
    studioTitle: string;
    serviceTitle: string;
    studioSubtitle: string;
    serviceSubtitle: string;
    uploadNewSource: string;
    publishedListings: string;
    completedSales: string;
    grossRevenue: string;
    netPayout: string;
    yourListings: string;
    uploadSource: string;
    noListings: string;
    uploadFirst: string;
    recentSales: string;
    noSales: string;
    membershipKicker: string;
    membershipTitle: string;
    membershipDesc: string;
    oneTimeActivation: string;
    sellerPass: string;
    pendingTitle: string;
    pendingDesc: string;
    studioNameLabel: string;
    studioNamePlaceholder: string;
    activating: string;
    purchaseButton: string;
    topUpFirst: string;
    signInToContinue: string;
    featHostingTitle: string;
    featHostingDesc: string;
    featPricingTitle: string;
    featPricingDesc: string;
    featPreviewTitle: string;
    featPreviewDesc: string;
    featDocsTitle: string;
    featDocsDesc: string;
    verifiedLockNote: string;
    withdrawKicker: string;
    withdrawTitle: string;
    withdrawSubtitle: string;
    withdrawableBalance: string;
    withdrawChannel: string;
    withdrawAccountNumber: string;
    withdrawAccountName: string;
    withdrawAmountLabel: string;
    withdrawSubmit: string;
    withdrawSubmitting: string;
    withdrawHistoryTitle: string;
    withdrawNoHistory: string;
    withdrawMinNote: string;
  };
  library: {
    kicker: string;
    title: string;
    subtitle: string;
    signInTitle: string;
    signInDesc: string;
    signInBtn: string;
    unlockedPackages: string;
    emptyPackages: string;
    licenseLabel: string;
    download: string;
    downloading: string;
    docs: string;
    orderHistory: string;
    noOrders: string;
  };
  bag: {
    kicker: string;
    checkout: string;
    empty: string;
    continueBrowsing: string;
    totalDue: string;
    yourBalance: string;
    insufficientBalance: string;
    topUpWallet: string;
    processing: string;
    completePurchase: string;
    signInToCheckout: string;
  };
  detail: {
    openLivePreview: string;
    previewProvided: string;
    noPreview: string;
    by: string;
    license: string;
    deliverable: string;
    stack: string;
    packagePrice: string;
    licenseKey: string;
    preparingArchive: string;
    downloadSourceFile: string;
    openLibrary: string;
    viewInBag: string;
    addToBagCheckout: string;
    bundledDocsKicker: string;
    bundledDocsTitle: string;
    unlockNote: string;
    loadingDocs: string;
    noDocsNote: string;
    downloadDoc: string;
  };
  admin: {
    kicker: string;
    title: string;
    subtitle: string;
    initCatalog: string;
    uploadSource: string;
    tabOverview: string;
    tabSources: string;
    tabTopUps: string;
    tabWithdrawals: string;
    tabSellers: string;
    tabDocuments: string;
    tabOrders: string;
    sourceSalesVol: string;
    sellerServiceRev: string;
    totalSources: string;
    activeSellerFee: string;
    sellerConfigKicker: string;
    sellerConfigTitle: string;
    sellerPriceLabel: string;
    commissionLabel: string;
    saveSellerPricing: string;
    saving: string;
    accessRequired: string;
  };
  footer: {
    description: string;
    sourcesHeader: string;
    allPackages: string;
    myLibrary: string;
    documentsHeader: string;
    commercialLicenses: string;
    submissionStandards: string;
    buyerProtection: string;
    sellerHeader: string;
    activatePass: string;
    signInGoogle: string;
    adminPanel: string;
    languageLabel: string;
    rights: string;
    currencyAuth: string;
    cookieSettings: string;
  };
  notifications: {
    promptTitle: string;
    promptDesc: string;
    allowBtn: string;
    dontAllowBtn: string;
    bellTitle: string;
    markAllRead: string;
    emptyTitle: string;
    emptyDesc: string;
    statusAllowed: string;
    statusDenied: string;
    enableNow: string;
    newSourceBadge: string;
    newSourceToastPrefix: string;
    viewSource: string;
  };
  cookies: {
    bannerTitle: string;
    bannerDesc: string;
    acceptAll: string;
    essentialOnly: string;
    customize: string;
    modalTitle: string;
    modalDesc: string;
    essentialTitle: string;
    essentialDesc: string;
    essentialAlwaysOn: string;
    preferencesTitle: string;
    preferencesDesc: string;
    analyticsTitle: string;
    analyticsDesc: string;
    savePreferences: string;
    close: string;
  };
  confirm: {
    defaultTitle: string;
    actionCheckLabel: string;
    cancelBtn: string;
    confirmBtn: string;
    dangerConfirmBtn: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    nav: {
      catalog: 'Catalog',
      documents: 'Documents',
      sellerService: 'Seller Service',
      library: 'Library',
      admin: 'Admin',
      bag: 'Bag',
      signIn: 'Sign In with Google',
      signOut: 'Sign Out',
      language: 'Language',
      wallet: 'SSC',
    },
    hero: {
      kickerPrefix: 'Source Store',
      headline: 'CURATED SOURCE ARCHITECTURE',
      subtitle:
        'Production-ready web, SaaS, and mobile codebases crafted for engineering teams. Purchase with SSC Coins (1 SSC = 1 MMK) with verified code audits and full documentation.',
      exploreCatalog: 'Explore Catalog',
      becomeSeller: 'Become a Seller',
      openSellerStudio: 'Open Seller Studio',
    },
    catalog: {
      verifiedInventory: 'Instant Public Marketplace',
      featuredSources: 'FEATURED SOURCES',
      searchPlaceholder: 'Search title, stack, or category...',
      allCategory: 'All Categories',
      allVerification: 'All Status',
      verifiedOnly: 'Verified Only',
      unverifiedOnly: 'Unverified Only',
      verifiedLabel: 'Verified',
      unverifiedLabel: 'Unverified',
      noMatchesTitle: 'No matching source packages',
      noMatchesDesc: 'Adjust your search query or clear the selected category filter.',
      emptyCatalogTitle: 'No source packages published yet',
      emptyCatalogDesc: 'Verified creators and administrators can publish real source packages directly here.',
      resetFilters: 'Reset Filters',
      details: 'Details',
      addToBag: 'Add to Bag',
      owned: 'Owned',
      ownListing: 'Your Listing',
      docsSuffix: 'Docs',
      philosophyKicker: 'Architecture & Licensing',
      philosophyTitle: 'PHILOSOPHY',
      philosophyDesc:
        'Sellers publish directly to the public catalog—no approval bottleneck. Admins download and audit source archives to award the Verified badge, locking base prices while permitting discounts.',
      inspectDocs: 'Inspect Official Selling Documents',
      marketplaceKicker: 'Creator Marketplace',
      publishTitle: 'PUBLISH YOUR OWN SOURCE PACKAGES',
      publishDesc:
        'Activate the Seller Service pass using SSC Coins to publish source archives instantly, set pricing in SSC, and pay only 1% marketplace commission per sale.',
      sellerPassLabel: 'Seller Service Pass',
      feature1: 'Instant public listing (no approval wait)',
      feature2Prefix: '1 SSC = 1 MMK · Commission',
      feature3: 'Optional live demo & preview image support',
      goToStudio: 'Go to Seller Studio',
      purchaseSellerService: 'Purchase Seller Service',
    },
    wallet: {
      kicker: 'Source Store Coin',
      title: 'SSC WALLET & WAVE TOP-UP',
      balanceLabel: 'Available Balance',
      rateNote: '1 SSC = 1 MMK · Wave Pay only for buying SSC Coins',
      topUpTitle: 'Buy SSC via Wave Pay',
      transferTo:
        'Generate a live Wave Pay receiver account, transfer the exact MMK amount, and verify with your last 5 digits or full Trx ID:',
      accountNumber: 'Wave Phone Number',
      accountName: 'Wave Account Name',
      amountLabel: 'Amount (MMK / SSC) *',
      methodLabel: 'Payment Channel',
      senderPhoneLabel: 'Sender / Verification',
      referenceLabel: 'Wave Pay Last 5 Digits or Full Trx ID *',
      submitTopUp: 'Verify Wave Payment',
      submitting: 'Submitting Request...',
      getDepositAccount: 'Get Wave Pay Account',
      gettingDepositAccount: 'Requesting Wave Account...',
      verifyAndCredit: 'Verify Payment & Record SSC',
      verifyingPayment: 'Verifying with Wave PayGate...',
      changeAmount: 'Change Amount',
      trxCodeLabel: 'Wave Pay Last 5 Digits or Full Trx ID *',
      trxCodePlaceholder: 'e.g. 48291 or full Trx ID',
      historyTitle: 'Recent Wave Pay Top-Ups',
      noHistory: 'No Wave Pay top-up transactions yet.',
    },
    documents: {
      kicker: 'Governance & Legal Specs',
      title: 'SELLING DOCUMENTS',
      subtitle:
        'Official licensing terms, creator Seller Service agreements, submission checklists, and SSC Coin policies published by Source Store.',
      empty: 'No published selling documents found.',
      version: 'Version',
      downloadMd: 'Download .MD',
    },
    seller: {
      kicker: 'Creator Program',
      studioTitle: 'SELLER STUDIO',
      serviceTitle: 'SELLER SERVICE',
      studioSubtitle:
        'Uploads go public immediately as Unverified. Once Admin audits and marks a source Verified, base price and deletion lock while Discounts (%) remain editable.',
      serviceSubtitle:
        'Activate Seller Service with SSC Coins (1 SSC = 1 MMK) to publish, price, and distribute your source code packages with 1% platform commission.',
      uploadNewSource: 'Upload New Source',
      publishedListings: 'Published Listings',
      completedSales: 'Completed Sales',
      grossRevenue: 'Gross Revenue',
      netPayout: 'Net Payout',
      yourListings: 'Your Source Listings',
      uploadSource: 'Upload Source',
      noListings: 'You have not uploaded any source packages yet.',
      uploadFirst: 'Upload Your First Source',
      recentSales: 'Recent Sales Ledger',
      noSales: 'No sales recorded yet.',
      membershipKicker: 'Membership Specification',
      membershipTitle: 'Everything included with Seller Service',
      membershipDesc:
        'Activating Seller Service with SSC Coins unlocks your personal Seller Studio. Uploads go public instantly without waiting for approval.',
      oneTimeActivation: 'One-Time Activation',
      sellerPass: 'Seller Service Pass',
      pendingTitle: 'Pending Admin Verification',
      pendingDesc:
        'Your Seller Service request has been recorded and is awaiting Admin activation.',
      studioNameLabel: 'Studio / Developer Name *',
      studioNamePlaceholder: 'e.g. Yangon Craft Studio',
      activating: 'Activating Seller Service...',
      purchaseButton: 'Pay with SSC & Activate',
      topUpFirst: 'Top Up SSC Balance First',
      signInToContinue: 'Sign In with Google to Continue',
      featHostingTitle: 'Instant Public Release',
      featHostingDesc: 'Listings publish directly without approval queue delays.',
      featPricingTitle: 'Verified Price Lock + Discounts',
      featPricingDesc: 'Edit price or delete while Unverified; apply Discounts (%) once Verified.',
      featPreviewTitle: 'Optional Previews',
      featPreviewDesc: 'Add preview images and live demo links—or publish pure code specs.',
      featDocsTitle: 'Only 1% Commission',
      featDocsDesc: 'Retain 99% of every sale directly in your SSC Coin balance.',
      verifiedLockNote: 'Verified: Base price & deletion locked · Discount % editable',
      withdrawKicker: 'SSC Cash-Out · 1 SSC = 1 MMK',
      withdrawTitle: 'Withdraw SSC to Wave Pay',
      withdrawSubtitle:
        'Convert your earned SSC Coin balance to Myanmar Kyats via Wave Pay (PayGate automated payout). Minimum 1,000 SSC.',
      withdrawableBalance: 'Withdrawable Balance',
      withdrawChannel: 'Payout Channel',
      withdrawAccountNumber: 'Wave Pay Phone Number *',
      withdrawAccountName: 'Wave Account Holder Name *',
      withdrawAmountLabel: 'Withdraw Amount (SSC / MMK) *',
      withdrawSubmit: 'Withdraw to Wave Pay',
      withdrawSubmitting: 'Processing Wave Payout...',
      withdrawHistoryTitle: 'Your SSC Withdrawal History',
      withdrawNoHistory: 'No SSC withdrawal requests submitted yet.',
      withdrawMinNote: 'Minimum withdrawal: 1,000 SSC (1,000 MMK) via Wave Pay',
    },
    library: {
      kicker: 'Digital Vault',
      title: 'MY LIBRARY',
      subtitle:
        'Access your purchased source packages, issued license keys, bundled selling documents, and SSC order receipts.',
      signInTitle: 'Sign in to access your purchased sources',
      signInDesc:
        'Your source downloads and commercial license keys are bound to your Google account.',
      signInBtn: 'Sign In with Google',
      unlockedPackages: 'Unlocked Source Packages',
      emptyPackages: 'You have not purchased any source packages yet.',
      licenseLabel: 'License',
      download: 'Download',
      downloading: 'Downloading...',
      docs: 'Docs',
      orderHistory: 'Order History',
      noOrders: 'No completed orders.',
    },
    bag: {
      kicker: 'SSC Coin Checkout',
      checkout: 'Bag',
      empty: 'Your bag is empty.',
      continueBrowsing: 'Continue Browsing',
      totalDue: 'Total Due',
      yourBalance: 'Your SSC Balance',
      insufficientBalance: 'Insufficient SSC balance. Top up via Wave Pay first.',
      topUpWallet: 'Top Up SSC Coins',
      processing: 'Processing SSC Payment...',
      completePurchase: 'Pay with SSC Coins',
      signInToCheckout: 'Sign In with Google to Checkout',
    },
    detail: {
      openLivePreview: 'Open Live Preview',
      previewProvided: 'Preview showcase provided by author.',
      noPreview: 'No visual preview attached — full source package and documents included.',
      by: 'By',
      license: 'License',
      deliverable: 'Deliverable',
      stack: 'Stack',
      packagePrice: 'Package Price',
      licenseKey: 'License Key',
      preparingArchive: 'Preparing Archive...',
      downloadSourceFile: 'Download Source File',
      openLibrary: 'Open Library',
      viewInBag: 'View in Bag',
      addToBagCheckout: 'Add to Bag & Checkout',
      bundledDocsKicker: 'Bundled Documentation',
      bundledDocsTitle: 'Selling Documents & Technical Specs',
      unlockNote: 'Full attachments unlock after purchase',
      loadingDocs: 'Loading attached documents...',
      noDocsNote:
        'Standard Commercial License and setup manifest are included in the source archive.',
      downloadDoc: 'Download Doc',
    },
    admin: {
      kicker: 'Administration Console',
      title: 'ADMIN PANEL',
      subtitle:
        'Download & verify seller sources, manage Wave Pay SSC top-ups & payouts, adjust Seller Service fee, and manage 1% commission.',
      initCatalog: 'Initialize Store Settings',
      uploadSource: 'Upload Source',
      tabOverview: 'Overview',
      tabSources: 'Sources & Verification',
      tabTopUps: 'SSC Top-Ups',
      tabWithdrawals: 'Seller Withdrawals',
      tabSellers: 'Seller Service & Pricing',
      tabDocuments: 'Selling Documents',
      tabOrders: 'Orders & Admins',
      sourceSalesVol: 'Source Sales Volume',
      sellerServiceRev: 'Seller Service Revenue',
      totalSources: 'Total Sources',
      activeSellerFee: 'Active Seller Service Fee',
      sellerConfigKicker: 'Dynamic Marketplace Pricing',
      sellerConfigTitle: 'Seller Service & SSC Settings',
      sellerPriceLabel: 'Seller Service Price (SSC) — Default: 35,000 SSC',
      commissionLabel: 'Platform Commission (%) — Default: 1%',
      saveSellerPricing: 'Save Settings',
      saving: 'Saving Settings...',
      accessRequired: 'Administrator access required.',
    },
    footer: {
      description:
        'Verified software codebases, SSC Coin commerce (1 SSC = 1 MMK), and engineering playbooks.',
      sourcesHeader: 'SOURCES',
      allPackages: 'All Source Packages',
      myLibrary: 'My Library & Keys',
      documentsHeader: 'DOCUMENTS',
      commercialLicenses: 'Commercial Licenses',
      submissionStandards: 'Submission Standards',
      buyerProtection: 'Buyer Protection Policy',
      sellerHeader: 'SELLER SERVICE',
      activatePass: 'Activate Seller Pass',
      signInGoogle: 'Sign In with Google',
      adminPanel: 'Admin Panel',
      languageLabel: 'Language Setting',
      rights: 'Source Store (SS). All rights reserved.',
      currencyAuth: 'Coin: SSC (1 SSC = 1 MMK) · Authenticated via Google Cloud Identity',
      cookieSettings: 'Cookie Settings',
    },
    notifications: {
      promptTitle: 'Allow New Source Notifications?',
      promptDesc:
        'Source Store wants to send you instant alerts whenever new source packages are published.',
      allowBtn: 'Allow',
      dontAllowBtn: "Don't Allow",
      bellTitle: 'Notifications',
      markAllRead: 'Mark all read',
      emptyTitle: 'No new source alerts yet.',
      emptyDesc: 'Newly uploaded source packages will appear here in real time.',
      statusAllowed: 'Alerts Enabled',
      statusDenied: 'Alerts Muted',
      enableNow: 'Allow Notifications',
      newSourceBadge: 'NEW SOURCE',
      newSourceToastPrefix: 'New Source Published',
      viewSource: 'View',
    },
    cookies: {
      bannerTitle: 'Cookie & Storage Access',
      bannerDesc:
        'Source Store uses essential cookies for Google sign-in security and bag state, plus optional preference and discovery cookies to enhance your browsing experience.',
      acceptAll: 'Accept All',
      essentialOnly: 'Essential Only',
      customize: 'Cookie Settings',
      modalTitle: 'Cookie Access Preferences',
      modalDesc:
        'Manage how Source Store stores cookies and browser preferences on this device.',
      essentialTitle: 'Strictly Necessary Cookies',
      essentialDesc:
        'Required for Google authentication session, shopping bag, and security protections.',
      essentialAlwaysOn: 'Always Active',
      preferencesTitle: 'Preference Cookies',
      preferencesDesc:
        'Remembers your selected language (EN / MM / IN) and notification permission choice.',
      analyticsTitle: 'Analytics & Discovery Cookies',
      analyticsDesc:
        'Helps highlight newly released categories and popular source architectures.',
      savePreferences: 'Save Preferences',
      close: 'Close',
    },
    confirm: {
      defaultTitle: 'Confirm Action',
      actionCheckLabel: 'Please Review & Confirm',
      cancelBtn: 'Cancel',
      confirmBtn: 'Confirm & Proceed',
      dangerConfirmBtn: 'Confirm & Delete',
    },
  },

  my: {
    nav: {
      catalog: 'ကတ်တလောက်',
      documents: 'စာရွက်စာတမ်းများ',
      sellerService: 'Seller ဝန်ဆောင်မှု',
      library: 'ကျွန်ုပ်၏ဖိုင်များ',
      admin: 'Admin',
      bag: 'ခြင်းတောင်း',
      signIn: 'Google ဖြင့်ဝင်မည်',
      signOut: 'ထွက်မည်',
      language: 'ဘာသာစကား',
      wallet: 'SSC',
    },
    hero: {
      kickerPrefix: 'Source Store',
      headline: 'စနစ်တကျ စိစစ်ထားသော Source များ',
      subtitle:
        'Web, SaaS နှင့် Mobile Source Code များကို SSC Coin (1 SSC = 1 MMK) ဖြင့် ဝယ်ယူရောင်းချနိုင်ပါသည်။',
      exploreCatalog: 'Source များကြည့်မည်',
      becomeSeller: 'Seller ဖြစ်ရန်',
      openSellerStudio: 'Seller Studio ဖွင့်မည်',
    },
    catalog: {
      verifiedInventory: 'တိုက်ရိုက် Public တင်နိုင်သော ဈေးကွက်',
      featuredSources: 'ရွေးချယ်ထားသော Source များ',
      searchPlaceholder: 'အမည်၊ နည်းပညာ သို့မဟုတ် အမျိုးအစား ရှာရန်...',
      allCategory: 'အမျိုးအစားအားလုံး',
      allVerification: 'အားလုံး',
      verifiedOnly: 'Verified များသာ',
      unverifiedOnly: 'Unverified များသာ',
      verifiedLabel: 'Verified',
      unverifiedLabel: 'Unverified',
      noMatchesTitle: 'ကိုက်ညီသော Source မတွေ့ပါ',
      noMatchesDesc: 'ရှာဖွေမှုစကားလုံး သို့မဟုတ် အမျိုးအစား ရွေးချယ်မှုကို ပြင်ဆင်ကြည့်ပါ။',
      emptyCatalogTitle: 'Source ဖိုင်များ မတင်ရသေးပါ',
      emptyCatalogDesc: 'Admin သို့မဟုတ် Seller များမှ Source အသစ်များ တင်လိုက်သည့်အခါ ဤနေရာတွင် ပေါ်လာပါမည်။',
      resetFilters: 'ပြန်လည်သတ်မှတ်မည်',
      details: 'အသေးစိတ်',
      addToBag: 'ခြင်းထဲထည့်မည်',
      owned: 'ဝယ်ယူပြီး',
      ownListing: 'သင့် Source',
      docsSuffix: 'စာရွက်စာတမ်း',
      philosophyKicker: 'တည်ဆောက်ပုံနှင့် စိစစ်မှု',
      philosophyTitle: 'PHILOSOPHY',
      philosophyDesc:
        'Seller များတင်သမျှကို Approve စောင့်စရာမလိုဘဲ Public တန်းဖြစ်ပါသည်။ Admin မှ ဒေါင်းလုဒ်စစ်ဆေးပြီး Verified သတ်မှတ်ပေးပါက ဈေးပြောင်းခြင်းနှင့် ဖျက်ခြင်းကို ကာကွယ်ထားပြီး Discount ချခွင့်ရှိပါသည်။',
      inspectDocs: 'တရားဝင် ရောင်းချမှုစာရွက်စာတမ်းများ ကြည့်ရှုရန်',
      marketplaceKicker: 'ဖန်တီးသူများအတွက် ဈေးကွက်',
      publishTitle: 'သင့်ကိုယ်ပိုင် Source များ ရောင်းချပါ',
      publishDesc:
        'Seller Service ကို SSC Coin ဖြင့် ဝယ်ယူပြီး Source ဖိုင်များ တိုက်ရိုက်တင်ရောင်းနိုင်ပါသည်။ ရောင်းရတိုင်း 1% Commission သာ ဖြတ်ပါသည်။',
      sellerPassLabel: 'Seller Service ဝန်ဆောင်မှု',
      feature1: 'Approve စောင့်စရာမလို Public တန်းဖြစ်ခြင်း',
      feature2Prefix: '1 SSC = 1 MMK · Commission',
      feature3: 'Preview ပုံနှင့် Demo Link (Optional) ထည့်နိုင်ခြင်း',
      goToStudio: 'Seller Studio သို့သွားမည်',
      purchaseSellerService: 'Seller Service ဝယ်ယူမည်',
    },
    wallet: {
      kicker: 'Source Store Coin',
      title: 'SSC ပိုက်ဆံအိတ်နှင့် Wave Pay ဖြည့်ရန်',
      balanceLabel: 'လက်ကျန် SSC',
      rateNote: '1 SSC = 1 MMK · SSC ဝယ်ယူရန် Wave Pay တစ်ခုတည်းသာ အသုံးပြုပါသည်',
      topUpTitle: 'Wave Pay ဖြင့် SSC ဝယ်ယူဖြည့်သွင်းရန်',
      transferTo:
        'ငွေပမာဏရွေးပြီး Wave Pay အကောင့်တောင်းယူပါ။ ငွေလွှဲပြီးနောက် နောက်ဆုံးဂဏန်း ၅ လုံး သို့မဟုတ် Trx ID ထည့်၍ စစ်ဆေးအတည်ပြုပါ -',
      accountNumber: 'Wave Pay ဖုန်းနံပါတ်',
      accountName: 'Wave အကောင့်အမည်',
      amountLabel: 'ငွေပမာဏ (MMK / SSC) *',
      methodLabel: 'ငွေပေးချေမှုနည်းလမ်း',
      senderPhoneLabel: 'အတည်ပြုမှု',
      referenceLabel: 'Wave Pay နောက်ဆုံး ၅ လုံး သို့မဟုတ် Trx ID *',
      submitTopUp: 'Wave ငွေလွှဲ အတည်ပြုမည်',
      submitting: 'တင်သွင်းနေသည်...',
      getDepositAccount: 'Wave Pay အကောင့်ရယူမည်',
      gettingDepositAccount: 'Wave အကောင့် ချိတ်ဆက်နေသည်...',
      verifyAndCredit: 'ငွေလွှဲစစ်ဆေးပြီး SSC ဖြည့်မည်',
      verifyingPayment: 'Wave PayGate ဖြင့် စစ်ဆေးနေသည်...',
      changeAmount: 'ပမာဏပြန်ပြောင်းမည်',
      trxCodeLabel: 'Wave Pay နောက်ဆုံးဂဏန်း ၅ လုံး သို့မဟုတ် Full Trx ID *',
      trxCodePlaceholder: 'ဥပမာ - 48291 သို့မဟုတ် Full Trx ID',
      historyTitle: 'Wave Pay SSC ဖြည့်သွင်းမှု မှတ်တမ်း',
      noHistory: 'Wave Pay ငွေဖြည့်သွင်းမှု မှတ်တမ်း မရှိသေးပါ။',
    },
    documents: {
      kicker: 'စည်းမျဉ်းနှင့် လိုင်စင်များ',
      title: 'ရောင်းချမှု စာရွက်စာတမ်းများ',
      subtitle:
        'Source Store မှ ထုတ်ပြန်ထားသော စီးပွားရေးလိုင်စင်များ၊ Seller Service သဘောတူညီချက်များနှင့် SSC Coin မူဝါဒများ။',
      empty: 'ထုတ်ပြန်ထားသော စာရွက်စာတမ်း မရှိသေးပါ။',
      version: 'ဗားရှင်း',
      downloadMd: '.MD ဒေါင်းလုဒ်လုပ်မည်',
    },
    seller: {
      kicker: 'ရောင်းချသူ အစီအစဉ်',
      studioTitle: 'SELLER STUDIO',
      serviceTitle: 'SELLER SERVICE',
      studioSubtitle:
        'တင်သမျှ Public တန်းဖြစ်ပါသည်။ Unverified ကို ဈေးပြောင်း/ဖျက်နိုင်ပြီး Verified ဖြစ်ပြီးပါက Discount (%) သာ ချနိုင်ပါသည်။',
      serviceSubtitle:
        'Source Store တွင် Source Code များ တင်ရောင်းချနိုင်ရန် SSC Coin ဖြင့် Seller Service ကို ဝယ်ယူပါ (Commission 1%)။',
      uploadNewSource: 'Source အသစ်တင်မည်',
      publishedListings: 'တင်ထားသော Source များ',
      completedSales: 'ရောင်းချပြီး အရေအတွက်',
      grossRevenue: 'စုစုပေါင်း ရောင်းရငွေ',
      netPayout: 'အသားတင် ရရှိငွေ',
      yourListings: 'သင်တင်ထားသော Source များ',
      uploadSource: 'Source တင်မည်',
      noListings: 'Source ဖိုင် မတင်ရသေးပါ။',
      uploadFirst: 'ပထမဆုံး Source တင်မည်',
      recentSales: 'ရောင်းချမှု မှတ်တမ်း',
      noSales: 'ရောင်းချမှု မရှိသေးပါ။',
      membershipKicker: 'ဝန်ဆောင်မှု အသေးစိတ်',
      membershipTitle: 'Seller Service တွင် ပါဝင်သောအချက်များ',
      membershipDesc:
        'SSC Coin ဖြင့် Seller Service ဝယ်ယူပြီးပါက Approve စောင့်စရာမလိုဘဲ Source များ Public တန်းတင်ရောင်းနိုင်ပါသည်။',
      oneTimeActivation: 'တစ်ကြိမ်တည်း ဝယ်ယူရုံဖြင့်',
      sellerPass: 'Seller Service Pass',
      pendingTitle: 'Admin စစ်ဆေးအတည်ပြုရန် စောင့်ဆိုင်းနေသည်',
      pendingDesc:
        'သင့် Seller Service တောင်းဆိုမှုကို Admin မှ အတည်ပြုပေးရန် စောင့်ဆိုင်းနေပါသည်။',
      studioNameLabel: 'Studio / Developer အမည် *',
      studioNamePlaceholder: 'ဥပမာ - Yangon Craft Studio',
      activating: 'အတည်ပြုနေသည်...',
      purchaseButton: 'SSC ဖြင့် ဝယ်ယူအသက်သွင်းမည်',
      topUpFirst: 'SSC Coin အရင်ဖြည့်ပါ',
      signInToContinue: 'ဆက်လက်လုပ်ဆောင်ရန် Google ဖြင့်ဝင်ပါ',
      featHostingTitle: 'Public တန်းဖြစ်ခြင်း',
      featHostingDesc: 'Approve စောင့်စရာမလိုဘဲ ချက်ချင်း Public ဖြစ်ပါသည်။',
      featPricingTitle: 'Verified / Unverified စနစ်',
      featPricingDesc: 'Unverified ကို ဈေးပြောင်း/ဖျက်နိုင်ပြီး Verified ကို Discount ချနိုင်သည်။',
      featPreviewTitle: 'Optional Preview',
      featPreviewDesc: 'Preview ပုံနှင့် Demo Link ထည့်နိုင်သလို မထည့်ဘဲလည်း တင်နိုင်သည်။',
      featDocsTitle: 'Commission 1% သာ',
      featDocsDesc: 'ရောင်းရငွေ၏ 99% ကို SSC Coin အဖြစ် တိုက်ရိုက်ရရှိပါမည်။',
      verifiedLockNote: 'Verified: မူလဈေးနှင့် ဖျက်ခွင့်ပိတ်ထားသည် · Discount % ချနိုင်သည်',
      withdrawKicker: 'SSC ငွေထုတ်ယူခြင်း · 1 SSC = 1 MMK',
      withdrawTitle: 'ရရှိထားသော SSC ကို Wave Pay ဖြင့် ထုတ်ယူရန်',
      withdrawSubtitle:
        'ရောင်းချ၍ရထားသော SSC Coin များကို Wave Pay ဖြင့် MMK ငွေသားအဖြစ် တိုက်ရိုက်ထုတ်ယူနိုင်ပါသည်။',
      withdrawableBalance: 'ထုတ်ယူနိုင်သော လက်ကျန် SSC',
      withdrawChannel: 'ငွေလက်ခံမည့်နည်းလမ်း',
      withdrawAccountNumber: 'Wave Pay ဖုန်းနံပါတ် *',
      withdrawAccountName: 'Wave အကောင့်အမည် *',
      withdrawAmountLabel: 'ထုတ်ယူမည့် ပမာဏ (SSC / MMK) *',
      withdrawSubmit: 'Wave Pay ဖြင့် ငွေထုတ်မည်',
      withdrawSubmitting: 'Wave Pay ငွေလွှဲပို့နေသည်...',
      withdrawHistoryTitle: 'SSC ငွေထုတ်ယူမှု မှတ်တမ်း',
      withdrawNoHistory: 'ငွေထုတ်ယူမှု တောင်းဆိုချက် မရှိသေးပါ။',
      withdrawMinNote: 'အနည်းဆုံး ထုတ်ယူနိုင်မှု - 1,000 SSC (1,000 MMK) · Wave Pay',
    },
    library: {
      kicker: 'ကိုယ်ပိုင်သိမ်းဆည်းခန်း',
      title: 'ကျွန်ုပ်၏ ဖိုင်များ',
      subtitle:
        'ဝယ်ယူထားသော Source ဖိုင်များ၊ License Key များ၊ စာရွက်စာတမ်းများနှင့် SSC ငွေပေးချေမှု မှတ်တမ်းများကို ရယူပါ။',
      signInTitle: 'ဝယ်ယူထားသော Source များကြည့်ရန် ဝင်ရောက်ပါ',
      signInDesc: 'သင့် Source ဒေါင်းလုဒ်များနှင့် License Key များကို Google အကောင့်ဖြင့် ချိတ်ဆက်ထားပါသည်။',
      signInBtn: 'Google ဖြင့်ဝင်မည်',
      unlockedPackages: 'ဝယ်ယူပြီး Source များ',
      emptyPackages: 'ဝယ်ယူထားသော Source မရှိသေးပါ။',
      licenseLabel: 'လိုင်စင်',
      download: 'ဒေါင်းလုဒ်',
      downloading: 'ဒေါင်းလုဒ်လုပ်နေသည်...',
      docs: 'စာရွက်စာတမ်း',
      orderHistory: 'အော်ဒါ မှတ်တမ်း',
      noOrders: 'အော်ဒါ မှတ်တမ်း မရှိသေးပါ။',
    },
    bag: {
      kicker: 'SSC Coin ငွေရှင်းခြင်း',
      checkout: 'ခြင်းတောင်း',
      empty: 'ခြင်းတောင်းထဲတွင် ဘာမှမရှိသေးပါ။',
      continueBrowsing: 'ဆက်လက်ကြည့်ရှုမည်',
      totalDue: 'စုစုပေါင်း ကျသင့် SSC',
      yourBalance: 'လက်ကျန် SSC Coin',
      insufficientBalance: 'SSC Coin မလုံလောက်ပါ။ Wave Pay ဖြင့် အရင်ဖြည့်ပါ။',
      topUpWallet: 'SSC Coin ဖြည့်မည်',
      processing: 'SSC ဖြင့် ငွေရှင်းနေသည်...',
      completePurchase: 'SSC Coin ဖြင့် ဝယ်ယူမည်',
      signInToCheckout: 'ငွေရှင်းရန် Google ဖြင့်ဝင်ပါ',
    },
    detail: {
      openLivePreview: 'Live Preview ဖွင့်ကြည့်မည်',
      previewProvided: 'ဖန်တီးသူမှ Preview ထည့်သွင်းထားပါသည်။',
      noPreview: 'Preview ပုံ မပါရှိပါ — Source ဖိုင်နှင့် စာရွက်စာတမ်း အပြည့်အစုံ ပါဝင်ပါသည်။',
      by: 'ဖန်တီးသူ',
      license: 'လိုင်စင်',
      deliverable: 'ဖိုင်အမျိုးအစား',
      stack: 'နည်းပညာ',
      packagePrice: 'ဈေးနှုန်း',
      licenseKey: 'လိုင်စင် Key',
      preparingArchive: 'ဖိုင်ပြင်ဆင်နေသည်...',
      downloadSourceFile: 'Source ဖိုင် ဒေါင်းလုဒ်လုပ်မည်',
      openLibrary: 'Library ဖွင့်မည်',
      viewInBag: 'ခြင်းတောင်းကြည့်မည်',
      addToBagCheckout: 'ခြင်းထဲထည့်ပြီး ဝယ်ယူမည်',
      bundledDocsKicker: 'တွဲဖက်ပါဝင်သော စာရွက်စာတမ်းများ',
      bundledDocsTitle: 'ရောင်းချမှု စာရွက်စာတမ်းနှင့် နည်းပညာအချက်အလက်များ',
      unlockNote: 'ဝယ်ယူပြီးပါက ဖိုင်အပြည့်အစုံ ဒေါင်းလုဒ်ရယူနိုင်ပါမည်',
      loadingDocs: 'စာရွက်စာတမ်းများ ရယူနေသည်...',
      noDocsNote: 'Standard Commercial License နှင့် Setup Manifest များ Source Archive ထဲတွင် ပါဝင်ပါသည်။',
      downloadDoc: 'စာရွက်စာတမ်း ဒေါင်းလုဒ်',
    },
    admin: {
      kicker: 'စီမံခန့်ခွဲမှု စနစ်',
      title: 'ADMIN PANEL',
      subtitle:
        'Seller တင်ထားသော Source များကို ဒေါင်းလုဒ်စစ်ပြီး Verified ပေးခြင်း၊ Wave Pay SSC Top-Up နှင့် Payout များ စီမံပါ။',
      initCatalog: 'Store ဆက်တင်များ သတ်မှတ်မည်',
      uploadSource: 'Source တင်မည်',
      tabOverview: 'ခြုံငုံသုံးသပ်ချက်',
      tabSources: 'Source နှင့် Verified စစ်ဆေးမှု',
      tabTopUps: 'SSC ငွေဖြည့်မှုများ',
      tabWithdrawals: 'Seller ငွေထုတ်မှုများ',
      tabSellers: 'Seller Service နှင့် ဈေးနှုန်း',
      tabDocuments: 'ရောင်းချမှု စာရွက်စာတမ်းများ',
      tabOrders: 'အော်ဒါနှင့် Admin များ',
      sourceSalesVol: 'Source ရောင်းရငွေ စုစုပေါင်း',
      sellerServiceRev: 'Seller Service ဝင်ငွေ',
      totalSources: 'စုစုပေါင်း Source များ',
      activeSellerFee: 'လက်ရှိ Seller Service ဈေးနှုန်း',
      sellerConfigKicker: 'ဈေးကွက် ဈေးနှုန်းပြင်ဆင်မှု',
      sellerConfigTitle: 'Seller Service နှင့် SSC ဆက်တင်များ',
      sellerPriceLabel: 'Seller Service ဈေးနှုန်း (SSC) — မူလ: 35,000 SSC',
      commissionLabel: 'ပလက်ဖောင်း ကော်မရှင် (%) — မူလ: 1%',
      saveSellerPricing: 'ဆက်တင်များ သိမ်းမည်',
      saving: 'သိမ်းဆည်းနေသည်...',
      accessRequired: 'Admin ခွင့်ပြုချက် လိုအပ်ပါသည်။',
    },
    footer: {
      description:
        'စိစစ်ထားသော Source Code များ၊ SSC Coin စနစ် (1 SSC = 1 MMK) နှင့် နည်းပညာလမ်းညွှန်များ။',
      sourcesHeader: 'SOURCES',
      allPackages: 'Source များအားလုံး',
      myLibrary: 'ကျွန်ုပ်၏ဖိုင်များနှင့် Key များ',
      documentsHeader: 'DOCUMENTS',
      commercialLicenses: 'စီးပွားရေး လိုင်စင်များ',
      submissionStandards: 'တင်သွင်းမှု စံနှုန်းများ',
      buyerProtection: 'ဝယ်ယူသူ ကာကွယ်ရေး မူဝါဒ',
      sellerHeader: 'SELLER SERVICE',
      activatePass: 'Seller Pass ဝယ်ယူမည်',
      signInGoogle: 'Google ဖြင့်ဝင်မည်',
      adminPanel: 'Admin Panel',
      languageLabel: 'ဘာသာစကား ရွေးချယ်ရန်',
      rights: 'Source Store (SS). မူပိုင်ခွင့်အားလုံးရှိသည်။',
      currencyAuth: 'Coin: SSC (1 SSC = 1 MMK) · Google Cloud Identity ဖြင့် ချိတ်ဆက်ထားသည်',
      cookieSettings: 'Cookie ဆက်တင်များ',
    },
    notifications: {
      promptTitle: 'Source အသစ် Noti များ လက်ခံမလား?',
      promptDesc:
        'Website တွင် Source အသစ်များ တင်တိုင်း ချက်ချင်း အသိပေးချက် (Notification) ပို့ပေးနိုင်ရန် ခွင့်ပြုပေးပါ။',
      allowBtn: 'Allow',
      dontAllowBtn: "Don't Allow",
      bellTitle: 'အသိပေးချက်များ',
      markAllRead: 'အားလုံးဖတ်ပြီး',
      emptyTitle: 'Source အသစ် အသိပေးချက် မရှိသေးပါ။',
      emptyDesc: 'Source အသစ်များ တင်လာသည့်အခါ ဤနေရာတွင် တိုက်ရိုက်ပေါ်လာပါမည်။',
      statusAllowed: 'Noti ဖွင့်ထားသည်',
      statusDenied: 'Noti ပိတ်ထားသည်',
      enableNow: 'Allow Notifications',
      newSourceBadge: 'SOURCE အသစ်',
      newSourceToastPrefix: 'Source အသစ်တင်လိုက်ပါပြီ',
      viewSource: 'ကြည့်မည်',
    },
    cookies: {
      bannerTitle: 'Cookie အသုံးပြုခွင့် (Cookie Access)',
      bannerDesc:
        'Source Store သည် Google ဝင်ရောက်မှု လုံခြုံရေးနှင့် ခြင်းတောင်းစနစ်အတွက် မရှိမဖြစ် Cookie များနှင့် သင့်အတွေ့အကြုံပိုကောင်းစေရန် Preference / Analytics Cookie များကို အသုံးပြုပါသည်။',
      acceptAll: 'အားလုံးလက်ခံမည် (Accept All)',
      essentialOnly: 'မရှိမဖြစ်သာ (Essential Only)',
      customize: 'Cookie ဆက်တင်',
      modalTitle: 'Cookie Access စီမံခန့်ခွဲမှု',
      modalDesc:
        'ဤစက်တွင် Source Store မှ Cookie နှင့် Preference များ သိမ်းဆည်းပုံကို စိတ်ကြိုက်ရွေးချယ်ပါ။',
      essentialTitle: 'မရှိမဖြစ် လိုအပ်သော Cookie များ',
      essentialDesc:
        'Google Login အတည်ပြုမှု၊ ခြင်းတောင်းနှင့် ဝဘ်ဆိုက်လုံခြုံရေးအတွက် အမြဲလိုအပ်ပါသည်။',
      essentialAlwaysOn: 'အမြဲဖွင့်ထားသည်',
      preferencesTitle: 'Preference Cookie များ',
      preferencesDesc:
        'သင်ရွေးချယ်ထားသော ဘာသာစကား (EN / MM / IN) နှင့် Noti ရွေးချယ်မှုကို မှတ်သားထားပေးသည်။',
      analyticsTitle: 'Analytics & Discovery Cookie များ',
      analyticsDesc:
        'လူကြိုက်များသော Category များနှင့် Source အသစ်များကို စနစ်တကျ ဖော်ပြနိုင်ရန် ကူညီပေးသည်။',
      savePreferences: 'သိမ်းဆည်းမည်',
      close: 'ပိတ်မည်',
    },
    confirm: {
      defaultTitle: 'လုပ်ဆောင်ချက် အတည်ပြုပါ',
      actionCheckLabel: 'ကျေးဇူးပြု၍ စစ်ဆေးအတည်ပြုပါ',
      cancelBtn: 'မလုပ်တော့ပါ',
      confirmBtn: 'အတည်ပြုပြီး ဆက်လုပ်မည်',
      dangerConfirmBtn: 'အတည်ပြုပြီး ဖျက်မည်',
    },
  },

  hi: {
    nav: {
      catalog: 'कैटलॉग',
      documents: 'दस्तावेज़',
      sellerService: 'सेलर सेवा',
      library: 'लाइब्रेरी',
      admin: 'एडमिन',
      bag: 'बैग',
      signIn: 'Google से साइन इन करें',
      signOut: 'साइन आउट',
      language: 'भाषा',
      wallet: 'SSC',
    },
    hero: {
      kickerPrefix: 'Source Store',
      headline: 'क्यूरेटेड सोर्स आर्किटेक्चर',
      subtitle:
        'इंजीनियरिंग टीमों के लिए तैयार वेब, SaaS और मोबाइल कोडबेस। SSC कॉइन (1 SSC = 1 MMK) से सत्यापित कोड और दस्तावेज़ के साथ खरीदें।',
      exploreCatalog: 'कैटलॉग देखें',
      becomeSeller: 'सेलर बनें',
      openSellerStudio: 'सेलर स्टूडियो खोलें',
    },
    catalog: {
      verifiedInventory: 'तत्काल पब्लिक मार्केटप्लेस',
      featuredSources: 'प्रमुख सोर्स पैकेज',
      searchPlaceholder: 'शीर्षक, टेक स्टैक या श्रेणी खोजें...',
      allCategory: 'सभी श्रेणियाँ',
      allVerification: 'सभी स्थिति',
      verifiedOnly: 'केवल Verified',
      unverifiedOnly: 'केवल Unverified',
      verifiedLabel: 'Verified',
      unverifiedLabel: 'Unverified',
      noMatchesTitle: 'कोई मेल खाने वाला सोर्स नहीं मिला',
      noMatchesDesc: 'अपनी खोज बदलें या श्रेणी फ़िल्टर साफ़ करें।',
      emptyCatalogTitle: 'अभी तक कोई सोर्स पैकेज प्रकाशित नहीं हुआ है',
      emptyCatalogDesc: 'एडमिन और सक्रिय सेलर द्वारा प्रकाशित वास्तविक सोर्स पैकेज यहाँ दिखाई देंगे।',
      resetFilters: 'फ़िल्टर रीसेट करें',
      details: 'विवरण',
      addToBag: 'बैग में जोड़ें',
      owned: 'खरीदा गया',
      ownListing: 'आपकी लिस्टिंग',
      docsSuffix: 'दस्तावेज़',
      philosophyKicker: 'आर्किटेक्चर और लाइसेंसिंग',
      philosophyTitle: 'PHILOSOPHY',
      philosophyDesc:
        'सेलर के अपलोड बिना किसी देरी के तुरंत पब्लिक हो जाते हैं। एडमिन सोर्स को डाउनलोड व जांचकर Verified बैज देते हैं, जिससे बेस प्राइस लॉक होता है पर डिस्काउंट दिया जा सकता है।',
      inspectDocs: 'आधिकारिक बिक्री दस्तावेज़ देखें',
      marketplaceKicker: 'क्रिएटर मार्केटप्लेस',
      publishTitle: 'अपने स्वयं के सोर्स पैकेज प्रकाशित करें',
      publishDesc:
        'SSC कॉइन से Seller Service सक्रिय करें, तुरंत सोर्स प्रकाशित करें और प्रत्येक बिक्री पर केवल 1% कमीशन दें।',
      sellerPassLabel: 'Seller Service पास',
      feature1: 'तत्काल पब्लिक लिस्टिंग (बिना अप्रूवल प्रतीक्षा)',
      feature2Prefix: '1 SSC = 1 MMK · कमीशन',
      feature3: 'वैकल्पिक लाइव डेमो और प्रीव्यू इमेज सपोर्ट',
      goToStudio: 'सेलर स्टूडियो पर जाएं',
      purchaseSellerService: 'Seller Service खरीदें',
    },
    wallet: {
      kicker: 'Source Store कॉइन',
      title: 'SSC वॉलेट और Wave Pay टॉप-अप',
      balanceLabel: 'उपलब्ध बैलेंस',
      rateNote: '1 SSC = 1 MMK · SSC खरीदने के लिए केवल Wave Pay उपलब्ध है',
      topUpTitle: 'Wave Pay से SSC खरीदें',
      transferTo:
        'लाइव Wave Pay प्राप्तकर्ता खाता प्राप्त करें, सटीक MMK राशि भेजें, और अंतिम 5 अंकों या Trx ID से सत्यापित करें:',
      accountNumber: 'Wave फ़ोन नंबर',
      accountName: 'Wave खाता नाम',
      amountLabel: 'राशि (MMK / SSC) *',
      methodLabel: 'भुगतान माध्यम',
      senderPhoneLabel: 'सत्यापन',
      referenceLabel: 'Wave Pay अंतिम 5 अंक या पूर्ण Trx ID *',
      submitTopUp: 'Wave भुगतान सत्यापित करें',
      submitting: 'अनुरोध भेजा जा रहा है...',
      getDepositAccount: 'Wave Pay खाता प्राप्त करें',
      gettingDepositAccount: 'Wave खाता प्राप्त हो रहा है...',
      verifyAndCredit: 'भुगतान सत्यापित कर SSC जोड़ें',
      verifyingPayment: 'Wave PayGate से सत्यापन हो रहा है...',
      changeAmount: 'राशि बदलें',
      trxCodeLabel: 'Wave Pay अंतिम 5 अंक या पूर्ण Trx ID *',
      trxCodePlaceholder: 'उदा. 48291 या पूर्ण Trx ID',
      historyTitle: 'हालिया Wave Pay टॉप-अप',
      noHistory: 'अभी तक कोई Wave Pay टॉप-अप नहीं।',
    },
    documents: {
      kicker: 'नियम और कानूनी विनिर्देश',
      title: 'बिक्री दस्तावेज़',
      subtitle:
        'Source Store द्वारा प्रकाशित आधिकारिक लाइसेंसिंग शर्तें, क्रिएटर Seller Service अनुबंध और SSC कॉइन नीतियाँ।',
      empty: 'कोई प्रकाशित बिक्री दस्तावेज़ नहीं मिला।',
      version: 'संस्करण',
      downloadMd: '.MD डाउनलोड करें',
    },
    seller: {
      kicker: 'क्रिएटर प्रोग्राम',
      studioTitle: 'SELLER STUDIO',
      serviceTitle: 'SELLER SERVICE',
      studioSubtitle:
        'अपलोड तुरंत Unverified के रूप में पब्लिक होते हैं। एडमिन द्वारा Verified होने पर बेस प्राइस और डिलीट लॉक हो जाते हैं, पर Discount (%) दिया जा सकता है।',
      serviceSubtitle:
        'Source Store पर सोर्स कोड बेचने के लिए SSC कॉइन (1 SSC = 1 MMK) से Seller Service खरीदें (1% कमीशन)।',
      uploadNewSource: 'नया सोर्स अपलोड करें',
      publishedListings: 'प्रकाशित लिस्टिंग',
      completedSales: 'पूर्ण बिक्री',
      grossRevenue: 'कुल राजस्व',
      netPayout: 'शुद्ध भुगतान',
      yourListings: 'आपकी सोर्स लिस्टिंग',
      uploadSource: 'सोर्स अपलोड करें',
      noListings: 'आपने अभी तक कोई सोर्स पैकेज अपलोड नहीं किया है।',
      uploadFirst: 'अपना पहला सोर्स अपलोड करें',
      recentSales: 'हालिया बिक्री विवरण',
      noSales: 'अभी तक कोई बिक्री दर्ज नहीं हुई है।',
      membershipKicker: 'सदस्यता विवरण',
      membershipTitle: 'Seller Service में क्या-क्या शामिल है',
      membershipDesc:
        'SSC कॉइन से Seller Service सक्रिय करने पर आपका Seller Studio खुलता है और अपलोड तुरंत पब्लिक होते हैं।',
      oneTimeActivation: 'एकमुश्त सक्रियण',
      sellerPass: 'Seller Service पास',
      pendingTitle: 'एडमिन सत्यापन लंबित है',
      pendingDesc:
        'आपका Seller Service अनुरोध दर्ज कर लिया गया है और एडमिन की स्वीकृति की प्रतीक्षा में है।',
      studioNameLabel: 'स्टूडियो / डेवलपर नाम *',
      studioNamePlaceholder: 'उदा. Studio Craft',
      activating: 'सक्रिय किया जा रहा है...',
      purchaseButton: 'SSC से भुगतान कर सक्रिय करें',
      topUpFirst: 'पहले SSC कॉइन टॉप-अप करें',
      signInToContinue: 'जारी रखने के लिए Google से साइन इन करें',
      featHostingTitle: 'तत्काल पब्लिक रिलीज़',
      featHostingDesc: 'लिस्टिंग बिना किसी अप्रूवल प्रतीक्षा के तुरंत पब्लिक होती हैं।',
      featPricingTitle: 'Verified प्राइस लॉक + डिस्काउंट',
      featPricingDesc: 'Unverified में कीमत बदलें/हटाएं; Verified में Discount (%) दें।',
      featPreviewTitle: 'वैकल्पिक प्रीव्यू',
      featPreviewDesc: 'प्रीव्यू इमेज और डेमो लिंक जोड़ें—या केवल कोड स्पेक्स प्रकाशित करें।',
      featDocsTitle: 'केवल 1% कमीशन',
      featDocsDesc: 'हर बिक्री का 99% सीधे आपके SSC कॉइन बैलेंस में जुड़ता है।',
      verifiedLockNote: 'Verified: बेस प्राइस व डिलीट लॉक · Discount % संपादन योग्य',
      withdrawKicker: 'SSC कैश-आउट · 1 SSC = 1 MMK',
      withdrawTitle: 'SSC को Wave Pay में निकासी करें',
      withdrawSubtitle: 'अपने अर्जित SSC कॉइन बैलेंस को Wave Pay के माध्यम से सीधे MMK में निकालें।',
      withdrawableBalance: 'निकासी योग्य बैलेंस',
      withdrawChannel: 'भुगतान माध्यम',
      withdrawAccountNumber: 'Wave Pay फ़ोन नंबर *',
      withdrawAccountName: 'Wave खाताधारक नाम *',
      withdrawAmountLabel: 'निकासी राशि (SSC / MMK) *',
      withdrawSubmit: 'Wave Pay में निकासी करें',
      withdrawSubmitting: 'Wave Pay भुगतान प्रोसेस हो रहा है...',
      withdrawHistoryTitle: 'SSC निकासी इतिहास',
      withdrawNoHistory: 'अभी तक कोई SSC निकासी अनुरोध नहीं है।',
      withdrawMinNote: 'न्यूनतम निकासी: 1,000 SSC (1,000 MMK) · Wave Pay',
    },
    library: {
      kicker: 'डिजिटल वॉल्ट',
      title: 'मेरी लाइब्रेरी',
      subtitle:
        'अपने खरीदे गए सोर्स पैकेज, जारी की गई लाइसेंस कुंजी, दस्तावेज़ और SSC रसीदें एक्सेस करें।',
      signInTitle: 'खरीदे गए सोर्स देखने के लिए साइन इन करें',
      signInDesc: 'आपके सोर्स डाउनलोड और लाइसेंस कुंजी आपके Google खाते से जुड़े हैं।',
      signInBtn: 'Google से साइन इन करें',
      unlockedPackages: 'अनलॉक किए गए सोर्स पैकेज',
      emptyPackages: 'आपने अभी तक कोई सोर्स पैकेज नहीं खरीदा है।',
      licenseLabel: 'लाइसेंस',
      download: 'डाउनलोड',
      downloading: 'डाउनलोड हो रहा है...',
      docs: 'दस्तावेज़',
      orderHistory: 'ऑर्डर इतिहास',
      noOrders: 'कोई पूर्ण ऑर्डर नहीं।',
    },
    bag: {
      kicker: 'SSC कॉइन चेकआउट',
      checkout: 'बैग',
      empty: 'आपका बैग खाली है।',
      continueBrowsing: 'ब्राउज़ करना जारी रखें',
      totalDue: 'कुल देय राशि',
      yourBalance: 'आपका SSC बैलेंस',
      insufficientBalance: 'SSC बैलेंस अपर्याप्त है। पहले Wave Pay से टॉप-अप करें।',
      topUpWallet: 'SSC कॉइन टॉप-अप करें',
      processing: 'SSC भुगतान हो रहा है...',
      completePurchase: 'SSC कॉइन से खरीदें',
      signInToCheckout: 'चेकआउट के लिए Google से साइन इन करें',
    },
    detail: {
      openLivePreview: 'लाइव प्रीव्यू खोलें',
      previewProvided: 'लेखक द्वारा प्रीव्यू शोकेस प्रदान किया गया।',
      noPreview: 'कोई विज़ुअल प्रीव्यू संलग्न नहीं — पूर्ण सोर्स पैकेज और दस्तावेज़ शामिल हैं।',
      by: 'द्वारा',
      license: 'लाइसेंस',
      deliverable: 'डिलिवरेबल',
      stack: 'टेक स्टैक',
      packagePrice: 'पैकेज मूल्य',
      licenseKey: 'लाइसेंस कुंजी',
      preparingArchive: 'आर्काइव तैयार हो रहा है...',
      downloadSourceFile: 'सोर्स फ़ाइल डाउनलोड करें',
      openLibrary: 'लाइब्रेरी खोलें',
      viewInBag: 'बैग में देखें',
      addToBagCheckout: 'बैग में जोड़ें और खरीदें',
      bundledDocsKicker: 'संलग्न प्रलेखन',
      bundledDocsTitle: 'बिक्री दस्तावेज़ और तकनीकी विवरण',
      unlockNote: 'खरीदारी के बाद सभी अनुलग्नक अनलॉक हो जाएंगे',
      loadingDocs: 'संलग्न दस्तावेज़ लोड हो रहे हैं...',
      noDocsNote: 'मानक व्यावसायिक लाइसेंस और सेटअप मैनिफ़ेस्ट सोर्स आर्काइव में शामिल हैं।',
      downloadDoc: 'दस्तावेज़ डाउनलोड करें',
    },
    admin: {
      kicker: 'प्रशासन कंसोल',
      title: 'ADMIN PANEL',
      subtitle:
        'सोर्स डाउनलोड कर Verified करें, Wave Pay SSC टॉप-अप व निकासी, और 1% कमीशन व शुल्क प्रबंधित करें।',
      initCatalog: 'स्टोर सेटिंग्स प्रारंभ करें',
      uploadSource: 'सोर्स अपलोड करें',
      tabOverview: 'अवलोकन',
      tabSources: 'सोर्स और वेरिफिकेशन',
      tabTopUps: 'SSC टॉप-अप',
      tabWithdrawals: 'सेलर निकासी',
      tabSellers: 'Seller Service और मूल्य',
      tabDocuments: 'बिक्री दस्तावेज़',
      tabOrders: 'ऑर्डर और एडमिन',
      sourceSalesVol: 'सोर्स बिक्री मात्रा',
      sellerServiceRev: 'Seller Service राजस्व',
      totalSources: 'कुल सोर्स',
      activeSellerFee: 'सक्रिय Seller Service शुल्क',
      sellerConfigKicker: 'डायनामिक मार्केटप्लेस मूल्य',
      sellerConfigTitle: 'Seller Service और SSC सेटिंग्स',
      sellerPriceLabel: 'Seller Service मूल्य (SSC) — डिफ़ॉल्ट: 35,000 SSC',
      commissionLabel: 'प्लेटफ़ॉर्म कमीशन (%) — डिफ़ॉल्ट: 1%',
      saveSellerPricing: 'सेटिंग्स सहेजें',
      saving: 'सहेजा जा रहा है...',
      accessRequired: 'एडमिन अनुमति आवश्यक है।',
    },
    footer: {
      description:
        'सत्यापित सॉफ़्टवेयर कोडबेस, SSC कॉइन प्रणाली (1 SSC = 1 MMK) और इंजीनियरिंग प्लेबुक।',
      sourcesHeader: 'SOURCES',
      allPackages: 'सभी सोर्स पैकेज',
      myLibrary: 'मेरी लाइब्रेरी और कुंजियाँ',
      documentsHeader: 'DOCUMENTS',
      commercialLicenses: 'व्यावसायिक लाइसेंस',
      submissionStandards: 'सबमिशन मानक',
      buyerProtection: 'खरीदार सुरक्षा नीति',
      sellerHeader: 'SELLER SERVICE',
      activatePass: 'सेलर पास सक्रिय करें',
      signInGoogle: 'Google से साइन इन करें',
      adminPanel: 'एडमिन पैनल',
      languageLabel: 'भाषा सेटिंग',
      rights: 'Source Store (SS). सर्वाधिकार सुरक्षित।',
      currencyAuth: 'कॉइन: SSC (1 SSC = 1 MMK) · Google Cloud Identity द्वारा प्रमाणित',
      cookieSettings: 'कुकी सेटिंग्स',
    },
    notifications: {
      promptTitle: 'नए सोर्स की सूचनाएं चालू करें?',
      promptDesc:
        'Source Store पर जब भी नए सोर्स पैकेज प्रकाशित हों, तुरंत अलर्ट पाने के लिए अनुमति दें।',
      allowBtn: 'Allow',
      dontAllowBtn: "Don't Allow",
      bellTitle: 'सूचनाएं',
      markAllRead: 'सभी पढ़े हुए मानें',
      emptyTitle: 'अभी कोई नई सोर्स सूचना नहीं है।',
      emptyDesc: 'नए सोर्स अपलोड होते ही यहाँ रीयल-टाइम में दिखाई देंगे।',
      statusAllowed: 'सूचनाएं चालू',
      statusDenied: 'सूचनाएं बंद',
      enableNow: 'सूचनाएं चालू करें',
      newSourceBadge: 'नया सोर्स',
      newSourceToastPrefix: 'नया सोर्स प्रकाशित हुआ',
      viewSource: 'देखें',
    },
    cookies: {
      bannerTitle: 'कुकी और स्टोरेज एक्सेस',
      bannerDesc:
        'Source Store Google साइन-इन सुरक्षा और बैग के लिए आवश्यक कुकीज़ तथा बेहतर अनुभव के लिए वैकल्पिक प्राथमिकता और एनालिटिक्स कुकीज़ का उपयोग करता है।',
      acceptAll: 'सभी स्वीकार करें',
      essentialOnly: 'केवल आवश्यक',
      customize: 'कुकी सेटिंग्स',
      modalTitle: 'कुकी एक्सेस प्राथमिकताएं',
      modalDesc: 'प्रबंधित करें कि Source Store इस डिवाइस पर कुकीज़ कैसे सहेजता है।',
      essentialTitle: 'अत्यंत आवश्यक कुकीज़',
      essentialDesc: 'Google लॉगिन सत्र, शॉपिंग बैग और सुरक्षा के लिए आवश्यक।',
      essentialAlwaysOn: 'हमेशा सक्रिय',
      preferencesTitle: 'प्राथमिकता कुकीज़',
      preferencesDesc: 'आपकी चुनी हुई भाषा और सूचना प्राथमिकता याद रखती है।',
      analyticsTitle: 'एनालिटिक्स और डिस्कवरी कुकीज़',
      analyticsDesc: 'लोकप्रिय श्रेणियों और नए सोर्स रिलीज़ को बेहतर दिखाने में मदद करती है।',
      savePreferences: 'प्राथमिकताएं सहेजें',
      close: 'बंद करें',
    },
    confirm: {
      defaultTitle: 'कार्रवाई की पुष्टि करें',
      actionCheckLabel: 'कृपया जांचें और पुष्टि करें',
      cancelBtn: 'रद्द करें',
      confirmBtn: 'पुष्टि करें और आगे बढ़ें',
      dangerConfirmBtn: 'पुष्टि करें और हटाएं',
    },
  },
};
