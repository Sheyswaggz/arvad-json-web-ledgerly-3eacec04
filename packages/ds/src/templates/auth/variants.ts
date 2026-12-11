// Generated from the recipe and the definition's choices; do not edit.
export const authOptions = {
  "frame": ["embedded","page"],
} as const;

export type AuthFrame = "embedded" | "page";

export interface AuthVariantProps {
  /** embedded: inside an app shell's content area, from its top; page: a page of its own: the card centred in the viewport. Default: embedded. */
  frame?: AuthFrame;
}

export const authDefaults = {"frame":"embedded"} as const;

/** The root's class and data attributes for these variant props. */
export function authAttributes(props: AuthVariantProps): Record<string, string> {
  return {
    className: "ds-auth",
    "data-frame": props.frame ?? authDefaults.frame,
  };
}

/** Component-owned copy (English), from the recipe. */
export const authCopy = {"email":"Email","password":"Password","name":"Full name","code":"Verification code","or":"Or","forgot":"Forgot password?","useLink":"Email me a link instead","noAccount":"New here?","haveAccount":"Already have an account?","continueWith":"Continue with {provider}","magicTitle":"Get a link by email","magicBody":"We'll email you a link that signs you in. No password needed.","magicAction":"Send link","codeTitle":"Check your email","codeBody":"Enter the 6-digit code we sent to {email}.","codeAction":"Verify","resend":"Send a new code","forgotTitle":"Reset your password","forgotBody":"Enter the email you use and we'll send a reset link.","forgotAction":"Send reset link","passwordHelp":"At least 8 characters"} as const;

/** Slot class names. */
export const authSlots = {"root":"ds-auth","panel":"ds-auth-panel","body":"ds-auth-body","intro":"ds-auth-intro","heading":"ds-auth-heading","providers":"ds-auth-providers","separator":"ds-auth-separator","rule":"ds-auth-rule","switch":"ds-auth-switch","logo":"ds-auth-logo","logoMark":"ds-auth-logo-mark","logoShape":"ds-auth-logo-shape","logoDetail":"ds-auth-logo-detail","logoName":"ds-auth-logo-name"} as const;
