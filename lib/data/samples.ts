import { RAFI_STORY } from "./fixtures";

/** One-click fictional sample inputs (UX-01 sample-data button, demo script §15). */
export const SAMPLES = {
  donation: {
    story: RAFI_STORY,
    beneficiaryAlias: "Noor",
    paymentNumber: "01712345678",
  },
  news: {
    claim: "Metro rail services in Dhaka will stop completely from Monday",
    publicationDate: "",
  },
  social: {
    handle: "@CampusAidHelp",
    platform: "facebook",
    claimedOrganization: "CampusAid",
    message:
      "Congratulations! Please send the OTP code within ten minutes to confirm your scholarship payment.",
  },
  link: {
    url: "https://offer.example/scholarship",
  },
  app: {
    appName: "CampusAid",
    claimedPublisher: "CampusAid Help Desk",
    platform: "android",
    installSource: "external-file",
    packageId: "com.campusaid.help",
    unsolicitedExternalInstall: true,
    remoteControlRequest: false,
  },
} as const;
