import type { ConnectionMethod, FilterId, Language, StreamState } from '../shared/types.ts';

export interface Translations {
  brand: string;
  nav: {
    home: string;
    pc: string;
    phone: string;
  };
  lang: {
    uz: string;
    en: string;
    ru: string;
  };
  common: {
    yes: string;
    no: string;
    cancel: string;
    close: string;
    copy: string;
    copied: string;
    download: string;
    refresh: string;
    retry: string;
    back: string;
    connect: string;
    disconnect: string;
    connected: string;
    disconnected: string;
    reconnecting: string;
    open: string;
    save: string;
    methodLabels: Record<ConnectionMethod, string>;
    stateLabels: Record<StreamState, string>;
    filterLabels: Record<FilterId, string>;
  };
  home: {
    heroTitle: string;
    heroSubtitle: string;
    openPcBtn: string;
    openPhoneBtn: string;
    heroCaption: string;
    rolePcTitle: string;
    rolePcDesc: string;
    rolePhoneTitle: string;
    rolePhoneDesc: string;
    methodsTitle: string;
    methodsSubtitle: string;
    methods: {
      qrTitle: string;
      qrDesc: string;
      serverTitle: string;
      serverDesc: string;
      bluetoothTitle: string;
      bluetoothDesc: string;
      emailTitle: string;
      emailDesc: string;
    };
    featureControlTitle: string;
    featureControlDesc: string;
    featureFiltersTitle: string;
    featureFiltersDesc: string;
    footerNote: string;
  };
  pc: {
    title: string;
    subtitle: string;
    serverNameLabel: string;
    serverNamePlaceholder: string;
    createServerBtn: string;
    updateServerBtn: string;
    closeServerBtn: string;
    serverActive: string;
    joinCodeLabel: string;
    autoApproveQr: string;
    autoApproveQrHint: string;
    tabs: {
      qr: string;
      server: string;
      bluetooth: string;
      email: string;
    };
    qrTitle: string;
    qrHint: string;
    copyLinkBtn: string;
    qrOpenDirectBtn: string;
    qrShareBtn: string;
    qrUrlLabel: string;
    qrUrlHint: string;
    serverTabTitle: string;
    serverTabHint: string;
    bluetoothTitle: string;
    bluetoothHint: string;
    bluetoothDiscoverableLabel: string;
    bluetoothScanBtn: string;
    bluetoothScanning: string;
    bluetoothPairedLabel: string;
    bluetoothUnsupported: string;
    bluetoothNote: string;
    emailTitle: string;
    emailHint: string;
    emailPlaceholder: string;
    emailSendBtn: string;
    emailSending: string;
    emailSentSmtp: string;
    emailReadyMailto: string;
    emailOpenGmail: string;
    emailOpenOutlook: string;
    emailOpenMailClient: string;
    emailCopyMessage: string;
    emailInvalid: string;
    waitingPhoneTitle: string;
    waitingPhoneHint: string;
    phoneOnlyNotice: string;
    pairedWith: string;
    disconnectPhoneBtn: string;
    snapshotBtn: string;
    mirrorBtn: string;
    fullscreenBtn: string;
    exitFullscreenBtn: string;
    transportWebrtc: string;
    transportRelay: string;
    pausedOverlay: string;
    stoppedOverlay: string;
    idleOverlay: string;
    incomingPhotosTitle: string;
    incomingPhotosEmpty: string;
    approvalTitle: string;
    approvalBody: string;
    approvalVia: string;
    approvalAllow: string;
    approvalDeny: string;
  };
  phone: {
    title: string;
    subtitle: string;
    deviceNameLabel: string;
    deviceNamePlaceholder: string;
    tabs: {
      servers: string;
      code: string;
      scan: string;
      bluetooth: string;
    };
    serversEmpty: string;
    serversEmptyHint: string;
    serverBusy: string;
    serverAvailable: string;
    serverRequestBtn: string;
    codeLabel: string;
    codePlaceholder: string;
    codeConnectBtn: string;
    codeInvalid: string;
    scanTitle: string;
    scanHint: string;
    scanStartBtn: string;
    scanStopBtn: string;
    scanDetected: string;
    scanNoCamera: string;
    scanUploadBtn: string;
    scanNotFoundImage: string;
    bluetoothTitle: string;
    bluetoothHint: string;
    bluetoothEnableBtn: string;
    bluetoothScanning: string;
    bluetoothNearbyPcTitle: string;
    bluetoothNearbyPcEmpty: string;
    bluetoothUnsupported: string;
    bluetoothPairedDevice: string;
    bluetoothNote: string;
    waitingApprovalTitle: string;
    waitingApprovalHint: string;
    cancelRequestBtn: string;
    rejectedTitle: string;
    rejectedDenied: string;
    rejectedBusy: string;
    rejectedNotFound: string;
    rejectedClosed: string;
    studioConnectedTo: string;
    modeVideo: string;
    modePhoto: string;
    startBtn: string;
    pauseBtn: string;
    resumeBtn: string;
    stopBtn: string;
    captureBtn: string;
    switchCameraBtn: string;
    mirrorBtn: string;
    filtersTitle: string;
    brightnessLabel: string;
    contrastLabel: string;
    resetAdjustBtn: string;
    cameraPermissionError: string;
    useVirtualFeedBtn: string;
    virtualFeedNotice: string;
    savedPhotoToast: string;
    galleryTitle: string;
    galleryEmpty: string;
  };
}

export const translations: Record<Language, Translations> = {
  uz: {
    brand: 'LenzLink',
    nav: {
      home: 'Bosh sahifa',
      pc: 'Kompyuter',
      phone: 'Telefon',
    },
    lang: {
      uz: 'UZ',
      en: 'EN',
      ru: 'RU',
    },
    common: {
      yes: 'Ha',
      no: "Yo'q",
      cancel: 'Bekor qilish',
      close: 'Yopish',
      copy: 'Nusxalash',
      copied: 'Nusxalandi',
      download: 'Yuklab olish',
      refresh: 'Yangilash',
      retry: 'Qayta urinish',
      back: 'Orqaga',
      connect: 'Ulanish',
      disconnect: 'Uzish',
      connected: 'Ulangan',
      disconnected: 'Uzilgan',
      reconnecting: 'Qayta ulanmoqda',
      open: 'Ochish',
      save: 'Saqlash',
      methodLabels: {
        qr: 'QR kod',
        code: 'Ulanish kodi',
        server: 'Server ro‘yxati',
        bluetooth: 'Bluetooth',
        email: 'Email havola',
      },
      stateLabels: {
        idle: 'Tayyor',
        live: 'Jonli',
        paused: 'Ushlab turildi',
        stopped: 'To‘xtatildi',
      },
      filterLabels: {
        none: 'Asl',
        warm: 'Iliq',
        cool: 'Salqin',
        bw: 'Oq-qora',
        vivid: 'Yorqin',
        vintage: 'Retro',
        contrast: 'Kontrast',
        soft: 'Yumshoq',
      },
    },
    home: {
      heroTitle: 'Telefon kamerangizni kamerasiz kompyuterga ulang',
      heroSubtitle:
        'QR kod, nomlangan server, Bluetooth yoki email havola orqali tezkor ulanish. Boshlash, ushlab turish va tugatish faqat telefondan boshqariladi.',
      openPcBtn: 'Kompyuter sifatida ochish',
      openPhoneBtn: 'Telefon sifatida ochish',
      heroCaption: 'Video va rasm bo‘limlari · Jonli filtrlar · UZ / EN / RU',
      rolePcTitle: 'Kompyuter (Qabul qiluvchi)',
      rolePcDesc:
        'Server yarating, nom bering, QR kodni ko‘rsating va kelayotgan ulanish so‘rovlarini Ha / Yo‘q bilan tasdiqlang.',
      rolePhoneTitle: 'Telefon (Kamera)',
      rolePhoneDesc:
        'QR kodni skanerlang yoki serverni tanlang. Filtrlarni qo‘llang, rasm oling va efirni faqat telefondan boshqaring.',
      methodsTitle: '4 xil ulanish usuli',
      methodsSubtitle:
        'Qaysi qurilma va tarmoqda bo‘lishingizdan qat’i nazar, eng qulay usulni tanlang.',
      methods: {
        qrTitle: 'QR kod bilan ulash',
        qrDesc:
          'Kompyuterda yaratilgan QR kodni telefoningiz kamerasi yoki sayt ichidagi skaner orqali o‘qing va tayyor kameraga ega bo‘ling.',
        serverTitle: 'Server nomi va kod',
        serverDesc:
          'Kompyuterda serverga nom bering. Telefonda serverlar ro‘yxati ko‘rinadi; ulanishda kompyuter Ha / Yo‘q deb tasdiqlaydi.',
        bluetoothTitle: 'Bluetooth orqali qidirish',
        bluetoothDesc:
          'Ikkala qurilmada Bluetoothni yoqing, yaqin qurilmalarni toping va juftlashib xavfsiz video oqimga o‘ting.',
        emailTitle: 'Email manzilga havola',
        emailDesc:
          'Ulanish havolasi va 6 belgili kodni to‘g‘ridan-to‘g‘ri email manzilga yuboring yoki bir bosishda nusxalang.',
      },
      featureControlTitle: 'Boshqaruv faqat telefonda',
      featureControlDesc:
        'Kompyuter faqat tasvirni qabul qiladi va tasdiqlaydi. Boshlash, ushlab turish va tugatish tugmalari faqat telefondan ishlaydi.',
      featureFiltersTitle: 'Video va rasm filtrlari',
      featureFiltersDesc:
        '8 ta tayyor filtr, yorqinlik va kontrast sozlamalari ham jonli videoda, ham olingan rasmlarda birdek ishlaydi.',
      footerNote: 'LenzLink · Kamerasiz kompyuterlar uchun telefon kamera ko‘prigi',
    },
    pc: {
      title: 'Kompyuter studiyasi',
      subtitle: 'Server yarating, telefonni ulang va tasvirni qabul qiling.',
      serverNameLabel: 'Server nomi',
      serverNamePlaceholder: 'Masalan: Ofis kompyuteri',
      createServerBtn: 'Server yaratish',
      updateServerBtn: 'Nomni yangilash',
      closeServerBtn: 'Serverni yopish',
      serverActive: 'Faol server',
      joinCodeLabel: 'Ulanish kodi',
      autoApproveQr: 'QR kod orqali darhol ulash',
      autoApproveQrHint:
        'Yoqilganda QR kodni skanerlagan telefon tasdiqlashsiz ulanadi. Kod va server ro‘yxatida har doim Ha / Yo‘q so‘raladi.',
      tabs: {
        qr: 'QR kod',
        server: 'Server va kod',
        bluetooth: 'Bluetooth',
        email: 'Email',
      },
      qrTitle: 'Telefonda skanerlang',
      qrHint:
        'Telefon kamerasi bilan yoki saytning Telefon → QR skaner bo‘limidan QR kodni o‘qing.',
      copyLinkBtn: 'Havolani nusxalash',
      qrOpenDirectBtn: 'Yangi oynada sinash',
      qrShareBtn: 'Ulashish',
      qrUrlLabel: 'Ulanish havolasi (haqiqiy sayt manzili)',
      qrUrlHint: 'Agar o‘z domeningiz bo‘lsa, shu yerda o‘zgartirishingiz mumkin.',
      serverTabTitle: 'Server ro‘yxati va ulanish kodi',
      serverTabHint:
        'Ushbu server telefonda yaratilgan serverlar ro‘yxatida ko‘rinadi. Telefon ulanmoqchi bo‘lsa, shu yerda Ha / Yo‘q oynasi chiqadi.',
      bluetoothTitle: 'Bluetooth orqali ulash',
      bluetoothHint:
        'Kompyuterda Bluetoothni yoqing va telefonni qidiring. Yaqin telefonlar Bluetooth orqali topiladi.',
      bluetoothDiscoverableLabel: 'Bluetooth ro‘yxatida ko‘rinsin',
      bluetoothScanBtn: 'Bluetooth yoqish va qidirish',
      bluetoothScanning: 'Qidirilmoqda...',
      bluetoothPairedLabel: 'Topilgan Bluetooth qurilma',
      bluetoothUnsupported:
        'Bu brauzerda Web Bluetooth qo‘llab-quvvatlanmaydi (Chrome / Edge tavsiya etiladi). Quyidagi mahalliy qidiruv orqali baribir ulanishingiz mumkin.',
      bluetoothNote:
        'Brauzerlar Bluetooth orqali to‘liq HD video uzatishni cheklaydi: Bluetooth qurilmani topib juftlashtiradi, video esa darhol xavfsiz WebRTC oqimi orqali keladi.',
      emailTitle: 'Emailga ulanish havolasi yuborish',
      emailHint:
        'Manzilni kiriting — hech qanday parol yoki SMTP sozlamasisiz Gmail, Outlook yoki pochta ilovasida tayyor xat ochiladi.',
      emailPlaceholder: 'ism@example.com',
      emailSendBtn: 'Taklif tayyorlash',
      emailSending: 'Tayyorlanmoqda...',
      emailSentSmtp: 'Taklif email manziliga yuborildi.',
      emailReadyMailto:
        'Tayyor! Quyidagi tugma orqali Gmail, Outlook yoki pochta ilovasidan darhol yuboring.',
      emailOpenGmail: 'Gmail orqali yuborish',
      emailOpenOutlook: 'Outlook orqali yuborish',
      emailOpenMailClient: 'Pochta ilovasida ochish',
      emailCopyMessage: 'Matnni nusxalash',
      emailInvalid: 'To‘g‘ri email manzilini kiriting.',
      waitingPhoneTitle: 'Telefon ulanishi kutilmoqda',
      waitingPhoneHint:
        'O‘ng paneldan QR kod, server kodi, Bluetooth yoki email orqali telefonni ulang.',
      phoneOnlyNotice: 'Boshlash, ushlab turish va tugatish faqat telefondan boshqariladi',
      pairedWith: 'Ulangan qurilma',
      disconnectPhoneBtn: 'Aloqani uzish',
      snapshotBtn: 'Kadrni saqlash',
      mirrorBtn: 'Aks ettirish',
      fullscreenBtn: 'To‘liq ekran',
      exitFullscreenBtn: 'Kichraytirish',
      transportWebrtc: 'WebRTC to‘g‘ridan-to‘g‘ri',
      transportRelay: 'Himoyalangan relay',
      pausedOverlay: 'Telefon efirni ushlab turibdi',
      stoppedOverlay: 'Telefon efirni tugatdi',
      idleOverlay: 'Telefondan “Boshlash” tugmasi bosilishi kutilmoqda',
      incomingPhotosTitle: 'Telefondan kelgan rasmlar',
      incomingPhotosEmpty:
        'Telefon Rasm bo‘limida suratga olganida bu yerda ko‘rinadi.',
      approvalTitle: 'Ulanish so‘rovi',
      approvalBody: 'qurilmasi ushbu kompyuter kamerasiga ulanmoqchi.',
      approvalVia: 'Ulanish usuli',
      approvalAllow: 'Ha, ulansin',
      approvalDeny: 'Yo‘q, rad etish',
    },
    phone: {
      title: 'Telefon kamerasi',
      subtitle: 'Kompyuterga ulaning va kamerani boshqaring.',
      deviceNameLabel: 'Telefon nomi',
      deviceNamePlaceholder: 'Masalan: Mening telefonim',
      tabs: {
        servers: 'Serverlar',
        code: 'Kod bilan',
        scan: 'QR skaner',
        bluetooth: 'Bluetooth',
      },
      serversEmpty: 'Hozircha faol serverlar yo‘q',
      serversEmptyHint:
        'Avval kompyuterda saytni ochib “Server yaratish” tugmasini bosing.',
      serverBusy: 'Band',
      serverAvailable: 'Bo‘sh',
      serverRequestBtn: 'Ulanishni so‘rash',
      codeLabel: '6 belgili ulanish kodi',
      codePlaceholder: 'AB3K7N',
      codeConnectBtn: 'Kod orqali ulanish',
      codeInvalid: '6 belgili kodni to‘liq kiriting.',
      scanTitle: 'QR kod skaneri',
      scanHint: 'Kamerani kompyuter ekranidagi QR kodga yo‘naltiring.',
      scanStartBtn: 'Skanerni yoqish',
      scanStopBtn: 'Skanerni to‘xtatish',
      scanDetected: 'QR kod topildi! Ulanmoqda...',
      scanNoCamera:
        'QR skaner uchun kamera ruxsati olinmadi. QR rasmini yuklang yoki kod orqali ulaning.',
      scanUploadBtn: 'QR rasmdan o‘qish',
      scanNotFoundImage: 'Tanlangan rasmda QR kod topilmadi.',
      bluetoothTitle: 'Bluetooth orqali ulash',
      bluetoothHint:
        'Telefonda Bluetoothni yoqing va kompyuterni qidiring.',
      bluetoothEnableBtn: 'Bluetooth yoqish va qidirish',
      bluetoothScanning: 'Qurilmalar qidirilmoqda...',
      bluetoothNearbyPcTitle: 'Bluetooth ko‘rinishidagi serverlar',
      bluetoothNearbyPcEmpty:
        'Kompyuterda Bluetooth bo‘limini oching — u shu yerda ko‘rinadi.',
      bluetoothUnsupported:
        'Bu brauzerda Web Bluetooth mavjud emas. Android Chrome yoki Desktop Chrome tavsiya etiladi. Quyidagi ro‘yxatdan mahalliy ulanishni ishlatishingiz mumkin.',
      bluetoothPairedDevice: 'Ulangan Bluetooth qurilma',
      bluetoothNote:
        'Bluetooth juftlashtiradi, jonli video oqim esa xavfsiz WebRTC orqali yuqori sifatda uzatiladi.',
      waitingApprovalTitle: 'Kompyuter tasdig‘i kutilmoqda',
      waitingApprovalHint:
        'kompyuterida “Ha” tugmasi bosilishini kuting.',
      cancelRequestBtn: 'So‘rovni bekor qilish',
      rejectedTitle: 'Ulanish amalga oshmadi',
      rejectedDenied: 'Kompyuter ulanish so‘rovini rad etdi.',
      rejectedBusy: 'Ushbu serverga boshqa telefon allaqachon ulangan.',
      rejectedNotFound: 'Bunday kodli faol server topilmadi.',
      rejectedClosed: 'Kompyuter serverni yopdi.',
      studioConnectedTo: 'Ulangan kompyuter',
      modeVideo: 'Video',
      modePhoto: 'Rasm',
      startBtn: 'Boshlash',
      pauseBtn: 'Ushlab turish',
      resumeBtn: 'Davom etish',
      stopBtn: 'Tugatish',
      captureBtn: 'Rasm olish',
      switchCameraBtn: 'Kamerani almashtirish',
      mirrorBtn: 'Aks ettirish',
      filtersTitle: 'Filtrlar',
      brightnessLabel: 'Yorqinlik',
      contrastLabel: 'Kontrast',
      resetAdjustBtn: 'Asliga qaytarish',
      cameraPermissionError:
        'Kameraga ruxsat berilmadi. Brauzer sozlamalaridan kamerani yoqing yoki sinov oqimini ishlating.',
      useVirtualFeedBtn: 'Sinov kamerasini ishlatish',
      virtualFeedNotice:
        'Haqiqiy kamera ruxsati yo‘qligi sababli sinov oqimi ishlamoqda.',
      savedPhotoToast: 'Rasm saqlandi va kompyuterga yuborildi',
      galleryTitle: 'Olingan rasmlar',
      galleryEmpty: 'Rasm olish tugmasi bosilganda suratlar shu yerda saqlanadi.',
    },
  },

  en: {
    brand: 'LenzLink',
    nav: {
      home: 'Home',
      pc: 'Computer',
      phone: 'Phone',
    },
    lang: {
      uz: 'UZ',
      en: 'EN',
      ru: 'RU',
    },
    common: {
      yes: 'Yes',
      no: 'No',
      cancel: 'Cancel',
      close: 'Close',
      copy: 'Copy',
      copied: 'Copied',
      download: 'Download',
      refresh: 'Refresh',
      retry: 'Retry',
      back: 'Back',
      connect: 'Connect',
      disconnect: 'Disconnect',
      connected: 'Connected',
      disconnected: 'Disconnected',
      reconnecting: 'Reconnecting',
      open: 'Open',
      save: 'Save',
      methodLabels: {
        qr: 'QR Code',
        code: 'Join Code',
        server: 'Server List',
        bluetooth: 'Bluetooth',
        email: 'Email Link',
      },
      stateLabels: {
        idle: 'Ready',
        live: 'Live',
        paused: 'Paused',
        stopped: 'Stopped',
      },
      filterLabels: {
        none: 'Original',
        warm: 'Warm',
        cool: 'Cool',
        bw: 'Mono',
        vivid: 'Vivid',
        vintage: 'Vintage',
        contrast: 'Contrast',
        soft: 'Soft',
      },
    },
    home: {
      heroTitle: 'Turn your phone into a camera for any webcam-less PC',
      heroSubtitle:
        'Pair with a QR code, named server with approval, Bluetooth discovery, or email link. Start, pause, and stop are controlled strictly from the phone.',
      openPcBtn: 'Open as Computer',
      openPhoneBtn: 'Open as Phone',
      heroCaption: 'Video & Photo modes · Live filters · UZ / EN / RU',
      rolePcTitle: 'Computer (Receiver)',
      rolePcDesc:
        'Create a named server, display the QR code, and approve or reject incoming phone requests with Yes / No.',
      rolePhoneTitle: 'Phone (Camera)',
      rolePhoneDesc:
        'Scan the QR code or pick a server. Apply live filters, shoot photos, and control the broadcast from your thumb zone.',
      methodsTitle: 'Four ways to pair',
      methodsSubtitle:
        'Pick whichever pairing workflow fits your computer and phone best.',
      methods: {
        qrTitle: 'QR Code Scan',
        qrDesc:
          'Scan the QR displayed on your PC using your phone camera or the built-in scanner to launch the live camera right away.',
        serverTitle: 'Named Server & Code',
        serverDesc:
          'Name your PC server. Phones see it in the live list and wait for the PC to press Yes or No before connecting.',
        bluetoothTitle: 'Bluetooth Discovery',
        bluetoothDesc:
          'Enable Bluetooth on both devices to discover nearby hardware and hand off securely to the live video stream.',
        emailTitle: 'Email Invite Link',
        emailDesc:
          'Send the join link and 6-character code straight to an email address, or copy it in one tap.',
      },
      featureControlTitle: 'Phone-only stream control',
      featureControlDesc:
        'The PC acts purely as a monitor and pairing gate. Only the phone can start, pause, or stop the camera feed.',
      featureFiltersTitle: 'Video and photo filters',
      featureFiltersDesc:
        'Apply 8 curated filters plus brightness and contrast adjustments directly to both the live video stream and captured photos.',
      footerNote: 'LenzLink · Wireless phone-to-PC camera bridge',
    },
    pc: {
      title: 'Computer Studio',
      subtitle: 'Create a server, pair your phone, and monitor the live feed.',
      serverNameLabel: 'Server name',
      serverNamePlaceholder: 'e.g. Office Desktop',
      createServerBtn: 'Create server',
      updateServerBtn: 'Update name',
      closeServerBtn: 'Close server',
      serverActive: 'Active server',
      joinCodeLabel: 'Join code',
      autoApproveQr: 'Allow instant QR pairing',
      autoApproveQrHint:
        'When enabled, QR scans connect immediately. Code and server list requests always ask Yes / No.',
      tabs: {
        qr: 'QR code',
        server: 'Server & code',
        bluetooth: 'Bluetooth',
        email: 'Email',
      },
      qrTitle: 'Scan with your phone',
      qrHint:
        'Use your phone camera or open Phone → QR scan inside this site.',
      copyLinkBtn: 'Copy invite link',
      qrOpenDirectBtn: 'Test link',
      qrShareBtn: 'Share link',
      qrUrlLabel: 'Pairing URL (public site address)',
      qrUrlHint: 'You can change this if you host on a custom domain.',
      serverTabTitle: 'Live server directory & code',
      serverTabHint:
        'Your named server appears live on phones. Incoming requests trigger a Yes / No approval prompt here.',
      bluetoothTitle: 'Bluetooth pairing',
      bluetoothHint:
        'Turn on Bluetooth on this computer to discover and pair your phone.',
      bluetoothDiscoverableLabel: 'Visible in Bluetooth list',
      bluetoothScanBtn: 'Enable Bluetooth & scan',
      bluetoothScanning: 'Scanning...',
      bluetoothPairedLabel: 'Paired Bluetooth device',
      bluetoothUnsupported:
        'Web Bluetooth is not supported in this browser (Chrome / Edge recommended). You can still pair via the live discovery list below.',
      bluetoothNote:
        'Browsers cannot carry HD video directly over Bluetooth GATT: Bluetooth handles discovery and pairing, while video streams securely over WebRTC.',
      emailTitle: 'Send invite link via email',
      emailHint:
        'No SMTP setup required: open a pre-filled invite directly in Gmail, Outlook, or your mail app.',
      emailPlaceholder: 'name@example.com',
      emailSendBtn: 'Prepare invite',
      emailSending: 'Preparing...',
      emailSentSmtp: 'Invite sent to the email address.',
      emailReadyMailto:
        'Ready to send! Choose Gmail, Outlook, or your mail app below.',
      emailOpenGmail: 'Send with Gmail',
      emailOpenOutlook: 'Send with Outlook',
      emailOpenMailClient: 'Open in mail app',
      emailCopyMessage: 'Copy message',
      emailInvalid: 'Enter a valid email address.',
      waitingPhoneTitle: 'Waiting for phone camera',
      waitingPhoneHint:
        'Connect a phone from the right panel using QR code, server code, Bluetooth, or email.',
      phoneOnlyNotice: 'Start, pause, and stop are controlled strictly from the phone',
      pairedWith: 'Paired device',
      disconnectPhoneBtn: 'Disconnect phone',
      snapshotBtn: 'Save frame',
      mirrorBtn: 'Mirror',
      fullscreenBtn: 'Fullscreen',
      exitFullscreenBtn: 'Exit fullscreen',
      transportWebrtc: 'WebRTC Direct',
      transportRelay: 'Secure Relay',
      pausedOverlay: 'Stream paused by phone',
      stoppedOverlay: 'Stream stopped by phone',
      idleOverlay: 'Waiting for Start on the phone',
      incomingPhotosTitle: 'Photos from phone',
      incomingPhotosEmpty:
        'Photos captured in Photo mode on the phone will appear here.',
      approvalTitle: 'Connection request',
      approvalBody: 'wants to connect as the camera for this computer.',
      approvalVia: 'Connection method',
      approvalAllow: 'Yes, allow',
      approvalDeny: 'No, decline',
    },
    phone: {
      title: 'Phone Camera',
      subtitle: 'Connect to a computer and control the camera.',
      deviceNameLabel: 'Device name',
      deviceNamePlaceholder: 'e.g. My Phone',
      tabs: {
        servers: 'Servers',
        code: 'Join code',
        scan: 'QR scan',
        bluetooth: 'Bluetooth',
      },
      serversEmpty: 'No active servers yet',
      serversEmptyHint:
        'Open this site on your computer and click “Create server” first.',
      serverBusy: 'Busy',
      serverAvailable: 'Available',
      serverRequestBtn: 'Request join',
      codeLabel: '6-character join code',
      codePlaceholder: 'AB3K7N',
      codeConnectBtn: 'Connect with code',
      codeInvalid: 'Enter the full 6-character code.',
      scanTitle: 'QR code scanner',
      scanHint: 'Point your camera at the QR code on the computer screen.',
      scanStartBtn: 'Start scanner',
      scanStopBtn: 'Stop scanner',
      scanDetected: 'QR code detected! Connecting...',
      scanNoCamera:
        'Camera permission denied for scanning. Upload a QR screenshot or use Join Code.',
      scanUploadBtn: 'Upload QR image',
      scanNotFoundImage: 'No QR code found in the selected image.',
      bluetoothTitle: 'Bluetooth pairing',
      bluetoothHint:
        'Turn on Bluetooth on your phone to discover the computer.',
      bluetoothEnableBtn: 'Enable Bluetooth & scan',
      bluetoothScanning: 'Searching nearby...',
      bluetoothNearbyPcTitle: 'Bluetooth-visible servers',
      bluetoothNearbyPcEmpty:
        'Open the Bluetooth tab on your computer and it will appear here.',
      bluetoothUnsupported:
        'Web Bluetooth is unavailable in this browser (use Chrome on Android or Desktop). You can still connect using the live list below.',
      bluetoothPairedDevice: 'Paired Bluetooth device',
      bluetoothNote:
        'Bluetooth discovers and pairs the device; live HD video streams securely over WebRTC.',
      waitingApprovalTitle: 'Waiting for PC approval',
      waitingApprovalHint:
        'Confirm by pressing “Yes” on the computer screen.',
      cancelRequestBtn: 'Cancel request',
      rejectedTitle: 'Connection declined',
      rejectedDenied: 'The computer declined your connection request.',
      rejectedBusy: 'Another phone is already connected to that server.',
      rejectedNotFound: 'No active server found with that code.',
      rejectedClosed: 'The computer closed this server.',
      studioConnectedTo: 'Connected to',
      modeVideo: 'Video',
      modePhoto: 'Photo',
      startBtn: 'Start',
      pauseBtn: 'Pause',
      resumeBtn: 'Resume',
      stopBtn: 'Stop',
      captureBtn: 'Take photo',
      switchCameraBtn: 'Switch camera',
      mirrorBtn: 'Mirror',
      filtersTitle: 'Filters',
      brightnessLabel: 'Brightness',
      contrastLabel: 'Contrast',
      resetAdjustBtn: 'Reset',
      cameraPermissionError:
        'Camera access was denied. Enable it in browser settings or use the test feed to preview controls.',
      useVirtualFeedBtn: 'Use test camera feed',
      virtualFeedNotice:
        'Using test camera feed because real camera access is unavailable.',
      savedPhotoToast: 'Photo saved and sent to computer',
      galleryTitle: 'Captured photos',
      galleryEmpty: 'Photos you take will appear here and on the PC.',
    },
  },

  ru: {
    brand: 'LenzLink',
    nav: {
      home: 'Главная',
      pc: 'Компьютер',
      phone: 'Телефон',
    },
    lang: {
      uz: 'UZ',
      en: 'EN',
      ru: 'RU',
    },
    common: {
      yes: 'Да',
      no: 'Нет',
      cancel: 'Отмена',
      close: 'Закрыть',
      copy: 'Копировать',
      copied: 'Скопировано',
      download: 'Скачать',
      refresh: 'Обновить',
      retry: 'Повторить',
      back: 'Назад',
      connect: 'Подключить',
      disconnect: 'Отключить',
      connected: 'Подключено',
      disconnected: 'Отключено',
      reconnecting: 'Переподключение',
      open: 'Открыть',
      save: 'Сохранить',
      methodLabels: {
        qr: 'QR-код',
        code: 'Код доступа',
        server: 'Список серверов',
        bluetooth: 'Bluetooth',
        email: 'Ссылка по email',
      },
      stateLabels: {
        idle: 'Готово',
        live: 'В эфире',
        paused: 'На паузе',
        stopped: 'Остановлено',
      },
      filterLabels: {
        none: 'Оригинал',
        warm: 'Тёплый',
        cool: 'Холодный',
        bw: 'Ч/Б',
        vivid: 'Яркий',
        vintage: 'Винтаж',
        contrast: 'Контраст',
        soft: 'Мягкий',
      },
    },
    home: {
      heroTitle: 'Превратите телефон в камеру для компьютера без веб-камеры',
      heroSubtitle:
        'Подключение по QR-коду, имени сервера с подтверждением, Bluetooth или email. Старт, пауза и стоп управляются только с телефона.',
      openPcBtn: 'Открыть как компьютер',
      openPhoneBtn: 'Открыть как телефон',
      heroCaption: 'Видео и фото · Живые фильтры · UZ / EN / RU',
      rolePcTitle: 'Компьютер (Приёмник)',
      rolePcDesc:
        'Создайте сервер с именем, покажите QR-код и подтверждайте входящие запросы кнопками Да / Нет.',
      rolePhoneTitle: 'Телефон (Камера)',
      rolePhoneDesc:
        'Отсканируйте QR-код или выберите сервер. Включайте фильтры, делайте фото и управляйте трансляцией только с телефона.',
      methodsTitle: '4 способа подключения',
      methodsSubtitle:
        'Выберите удобный способ соединения между компьютером и смартфоном.',
      methods: {
        qrTitle: 'Сканирование QR-кода',
        qrDesc:
          'Отсканируйте QR-код с экрана ПК камерой телефона или встроенным сканером сайта для мгновенного запуска.',
        serverTitle: 'Имя сервера и код',
        serverDesc:
          'Назовите сервер на ПК. Он появится на телефоне, а при подключении ПК спросит Да / Нет.',
        bluetoothTitle: 'Поиск по Bluetooth',
        bluetoothDesc:
          'Включите Bluetooth на обоих устройствах, найдите пару рядом и перейдите к защищённой трансляции.',
        emailTitle: 'Ссылка на email',
        emailDesc:
          'Отправьте ссылку и 6-значный код на email или скопируйте сообщение одним нажатием.',
      },
      featureControlTitle: 'Управление только с телефона',
      featureControlDesc:
        'Компьютер только принимает видео и подтверждает вход. Кнопки старт, пауза и стоп доступны исключительно на телефоне.',
      featureFiltersTitle: 'Фильтры для видео и фото',
      featureFiltersDesc:
        '8 фильтров, яркость и контраст применяются в реальном времени и к видеопотоку, и к снимкам.',
      footerNote: 'LenzLink · Мост между камерой телефона и компьютером',
    },
    pc: {
      title: 'Студия компьютера',
      subtitle: 'Создайте сервер, подключите телефон и принимайте видео.',
      serverNameLabel: 'Имя сервера',
      serverNamePlaceholder: 'Например: Офисный ПК',
      createServerBtn: 'Создать сервер',
      updateServerBtn: 'Обновить имя',
      closeServerBtn: 'Закрыть сервер',
      serverActive: 'Активный сервер',
      joinCodeLabel: 'Код подключения',
      autoApproveQr: 'Мгновенное подключение по QR',
      autoApproveQrHint:
        'При включении QR-код подключает сразу. Вход по коду и списку серверов всегда требует Да / Нет.',
      tabs: {
        qr: 'QR-код',
        server: 'Сервер и код',
        bluetooth: 'Bluetooth',
        email: 'Email',
      },
      qrTitle: 'Отсканируйте телефоном',
      qrHint:
        'Наведите камеру телефона или откройте на сайте Телефон → QR-сканер.',
      copyLinkBtn: 'Копировать ссылку',
      qrOpenDirectBtn: 'Проверить ссылку',
      qrShareBtn: 'Поделиться',
      qrUrlLabel: 'Ссылка подключения (публичный адрес)',
      qrUrlHint: 'Можно заменить на свой домен при необходимости.',
      serverTabTitle: 'Список серверов и код',
      serverTabHint:
        'Этот сервер виден в списке на телефонах. При запросе здесь появится окно Да / Нет.',
      bluetoothTitle: 'Подключение по Bluetooth',
      bluetoothHint:
        'Включите Bluetooth на компьютере для поиска и сопряжения телефона.',
      bluetoothDiscoverableLabel: 'Показывать в списке Bluetooth',
      bluetoothScanBtn: 'Включить Bluetooth и искать',
      bluetoothScanning: 'Поиск...',
      bluetoothPairedLabel: 'Найденное Bluetooth-устройство',
      bluetoothUnsupported:
        'Web Bluetooth не поддерживается в этом браузере (рекомендуем Chrome / Edge). Используйте список обнаружения ниже.',
      bluetoothNote:
        'Браузеры не передают HD-видео напрямую через Bluetooth: Bluetooth выполняет поиск и пару, а видео идёт через защищённый WebRTC.',
      emailTitle: 'Отправить ссылку на email',
      emailHint:
        'SMTP не требуется: откройте готовое письмо сразу в Gmail, Outlook или почтовом приложении.',
      emailPlaceholder: 'name@example.com',
      emailSendBtn: 'Подготовить письмо',
      emailSending: 'Подготовка...',
      emailSentSmtp: 'Приглашение отправлено на указанный email.',
      emailReadyMailto:
        'Готово! Выберите Gmail, Outlook или почтовое приложение ниже.',
      emailOpenGmail: 'Отправить через Gmail',
      emailOpenOutlook: 'Отправить через Outlook',
      emailOpenMailClient: 'Открыть в почте',
      emailCopyMessage: 'Копировать текст',
      emailInvalid: 'Введите корректный email адрес.',
      waitingPhoneTitle: 'Ожидание камеры телефона',
      waitingPhoneHint:
        'Подключите телефон справа через QR-код, код сервера, Bluetooth или email.',
      phoneOnlyNotice: 'Старт, пауза и стоп управляются только с телефона',
      pairedWith: 'Подключённое устройство',
      disconnectPhoneBtn: 'Отключить телефон',
      snapshotBtn: 'Сохранить кадр',
      mirrorBtn: 'Зеркало',
      fullscreenBtn: 'На весь экран',
      exitFullscreenBtn: 'Свернуть',
      transportWebrtc: 'WebRTC напрямую',
      transportRelay: 'Защищённый релей',
      pausedOverlay: 'Трансляция на паузе (телефон)',
      stoppedOverlay: 'Трансляция остановлена (телефон)',
      idleOverlay: 'Ожидание нажатия «Старт» на телефоне',
      incomingPhotosTitle: 'Фото с телефона',
      incomingPhotosEmpty:
        'Снимки, сделанные в режиме Фото на телефоне, появятся здесь.',
      approvalTitle: 'Запрос на подключение',
      approvalBody: 'хочет подключиться как камера к этому компьютеру.',
      approvalVia: 'Способ подключения',
      approvalAllow: 'Да, разрешить',
      approvalDeny: 'Нет, отклонить',
    },
    phone: {
      title: 'Камера телефона',
      subtitle: 'Подключитесь к компьютеру и управляйте съёмкой.',
      deviceNameLabel: 'Имя устройства',
      deviceNamePlaceholder: 'Например: Мой телефон',
      tabs: {
        servers: 'Серверы',
        code: 'По коду',
        scan: 'QR-сканер',
        bluetooth: 'Bluetooth',
      },
      serversEmpty: 'Активных серверов пока нет',
      serversEmptyHint:
        'Сначала откройте сайт на компьютере и нажмите «Создать сервер».',
      serverBusy: 'Занят',
      serverAvailable: 'Свободен',
      serverRequestBtn: 'Запросить вход',
      codeLabel: '6-значный код подключения',
      codePlaceholder: 'AB3K7N',
      codeConnectBtn: 'Подключить по коду',
      codeInvalid: 'Введите полный 6-значный код.',
      scanTitle: 'Сканер QR-кода',
      scanHint: 'Наведите камеру на QR-код на экране компьютера.',
      scanStartBtn: 'Включить сканер',
      scanStopBtn: 'Остановить сканер',
      scanDetected: 'QR-код распознан! Подключение...',
      scanNoCamera:
        'Нет доступа к камере для сканирования. Загрузите фото QR или введите код.',
      scanUploadBtn: 'Загрузить фото QR',
      scanNotFoundImage: 'На выбранном изображении QR-код не найден.',
      bluetoothTitle: 'Подключение по Bluetooth',
      bluetoothHint:
        'Включите Bluetooth на телефоне для поиска компьютера.',
      bluetoothEnableBtn: 'Включить Bluetooth и искать',
      bluetoothScanning: 'Поиск устройств...',
      bluetoothNearbyPcTitle: 'Серверы, видимые по Bluetooth',
      bluetoothNearbyPcEmpty:
        'Откройте вкладку Bluetooth на компьютере — он появится здесь.',
      bluetoothUnsupported:
        'Web Bluetooth недоступен в этом браузере (используйте Chrome). Вы можете подключиться через список ниже.',
      bluetoothPairedDevice: 'Сопряжённое устройство Bluetooth',
      bluetoothNote:
        'Bluetooth находит и связывает устройство, а живое видео передаётся по WebRTC.',
      waitingApprovalTitle: 'Ожидание ответа компьютера',
      waitingApprovalHint:
        'Подтвердите подключение кнопкой «Да» на экране ПК.',
      cancelRequestBtn: 'Отменить запрос',
      rejectedTitle: 'Подключение отклонено',
      rejectedDenied: 'Компьютер отклонил запрос на подключение.',
      rejectedBusy: 'К этому серверу уже подключён другой телефон.',
      rejectedNotFound: 'Активный сервер с таким кодом не найден.',
      rejectedClosed: 'Компьютер закрыл сервер.',
      studioConnectedTo: 'Подключено к',
      modeVideo: 'Видео',
      modePhoto: 'Фото',
      startBtn: 'Старт',
      pauseBtn: 'Пауза',
      resumeBtn: 'Продолжить',
      stopBtn: 'Стоп',
      captureBtn: 'Сделать фото',
      switchCameraBtn: 'Сменить камеру',
      mirrorBtn: 'Зеркало',
      filtersTitle: 'Фильтры',
      brightnessLabel: 'Яркость',
      contrastLabel: 'Контраст',
      resetAdjustBtn: 'Сброс',
      cameraPermissionError:
        'Доступ к камере отклонён. Разрешите его в настройках или включите тестовый поток.',
      useVirtualFeedBtn: 'Использовать тестовую камеру',
      virtualFeedNotice:
        'Используется тестовый поток, так как камера недоступна.',
      savedPhotoToast: 'Фото сохранено и отправлено на ПК',
      galleryTitle: 'Снятые фото',
      galleryEmpty: 'Снимки появятся здесь и на компьютере.',
    },
  },
};
