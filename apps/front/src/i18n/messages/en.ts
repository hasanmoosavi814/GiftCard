import type { ValidationMessage } from "@giftcard/validation";
import type { ErrorCode } from "@giftcard/types";

const en = {
  metadata: {
    title: "GiftCard",
    description: "Digital wallet technical assessment.",
  },
  home: {
    title: "A wallet for DEMO funds",
    description:
      "Create an account, add fictional funds and send them to another user. It shows how a wallet behaves without any real money.",
    register: "Create account",
    login: "Sign in",
  },
  header: {
    skip: "Skip to content",
    demoNotice:
      "This is a demo. DEMO funds are fictional and no real payment takes place.",
  },
  auth: {
    email: "Email",
    password: "Password",
    passwordHint: "At least 8 characters, including a number.",
    showPassword: "Show password",
    show: "Show",
    hide: "Hide",
    login: {
      title: "Sign in",
      required: "Please sign in to continue.",
      submit: "Sign in",
      pending: "Signing in…",
      otherQuestion: "No account yet?",
      otherAction: "Create account",
    },
    register: {
      title: "Create account",
      description: "You get an empty DEMO wallet.",
      submit: "Create account",
      pending: "Creating account…",
      otherQuestion: "Already have an account?",
      otherAction: "Sign in",
    },
  },
  session: {
    checking: "Checking your session…",
    retry: "Try again",
    logout: "Sign out",
  },
  wallet: {
    title: "Your wallet",
    signedInAs: "You are signed in as <account></account>.",
    adminNotice:
      "Administrator accounts have no wallet. Review wallets and transactions through the admin API.",
    balance: {
      title: "Balance",
      loading: "Loading balance…",
      retry: "Try again",
      demoNote:
        "DEMO funds are fictional. They cannot be paid out or used outside this demo.",
    },
    topUp: {
      title: "Add DEMO funds",
      amount: "Amount",
      hint: "Up to {perRequest} at a time and {perDay} a day.",
      submit: "Add funds",
      sending: "Adding funds…",
      success: "{amount} added to your wallet.",
      pendingRequest: "Adding {amount} to your wallet.",
    },
    transfer: {
      title: "Send DEMO funds",
      recipient: "Recipient email",
      amount: "Amount",
      review: "Review transfer",
      reviewTitle: "Check the transfer before sending it",
      confirm: "Send now",
      sending: "Sending…",
      edit: "Change",
      success: "{amount} sent.",
      pendingRequest: "Sending {amount} to {recipient}.",
    },
    feedback: {
      transactionId: "Transaction ID: {id}",
      replayed:
        "This request had already been carried out. Nothing was charged twice.",
      uncertainTitle: "We could not confirm the result",
      uncertainHint:
        "Retry sends the same request again, so it is carried out at most once. If you discard it, check your history before sending it again.",
      retry: "Retry",
      discard: "Discard",
    },
    history: {
      title: "History",
      loading: "Loading history…",
      retry: "Try again",
      emptyTitle: "No transactions yet",
      emptyHint: "Add DEMO funds to see your first entry.",
      more: "Show more",
      loadingMore: "Loading more…",
      topUp: "Top-up",
      sent: "Transfer sent",
      received: "Transfer received",
      incoming: "+{amount}",
      outgoing: "−{amount}",
      transactionId: "ID {id}",
    },
  },
  money: {
    amount: "{amount} DEMO",
  },
  validation: {
    emailRequired: "Enter your email.",
    emailInvalid: "Enter a valid email, such as name@example.com.",
    passwordRequired: "Enter your password.",
    passwordTooShort: "Use at least 8 characters.",
    passwordTooLong: "Use at most 128 characters.",
    passwordNeedsDigit: "Add at least one number.",
    amountRequired: "Enter an amount.",
    amountInvalid:
      "Enter an amount such as 25 or 25.50, with at most two decimals.",
    amountTooSmall: "Enter an amount greater than zero.",
    amountTooLarge: "This amount is too large.",
    recipientIsSelf:
      "You cannot send funds to yourself. Enter another user's email.",
  } satisfies Record<ValidationMessage, string>,
  localeSwitcher: {
    label: "Language",
  },
  errors: {
    network: "Unable to connect to the server.",
    contactSupport: "Please try again or contact support.",
    codes: {
      UNAUTHENTICATED: "Please sign in to continue.",
      INVALID_CREDENTIALS: "Email or password is incorrect.",
      INVALID_SESSION: "Your session has expired. Please sign in again.",
      INVALID_TOKEN: "Invalid or expired authentication token.",
      FORBIDDEN: "You do not have permission to perform this action.",
      CSRF_INVALID:
        "Your request could not be verified. Please refresh and try again.",
      DEMO_DISABLED: "Demo top-ups are turned off.",
      INSUFFICIENT_ROLE: "Your role does not allow this operation.",
      INVALID_ROLE: "Invalid role specified.",
      NOT_FOUND: "The requested resource was not found.",
      USER_NOT_FOUND: "User not found.",
      RECORD_NOT_FOUND: "Record not found.",
      RECIPIENT_UNAVAILABLE: "This recipient cannot receive funds.",
      CONFLICT: "This action conflicts with existing data.",
      IDEMPOTENCY_CONFLICT:
        "This request key was already used with different details.",
      LIMIT_EXCEEDED: "This amount exceeds the allowed limit.",
      INSUFFICIENT_FUNDS: "Your balance is too low for this amount.",
      BALANCE_LIMIT: "The recipient's wallet cannot hold this amount.",
      DUPLICATE_ENTRY: "This item already exists.",
      EMAIL_ALREADY_EXISTS: "This email is already in use.",
      EMAIL_UNAVAILABLE: "This email cannot be used.",
      USERNAME_TAKEN: "This username is already taken.",
      BAD_USER_INPUT: "Please check your input data.",
      VALIDATION_ERROR: "One or more fields are invalid.",
      REQUIRED_FIELD: "This field is required.",
      INVALID_FORMAT: "Invalid format.",
      INVALID_AMOUNT: "Enter a valid amount.",
      INVALID_FILTER: "One or more filters are invalid.",
      SELF_TRANSFER: "You cannot send funds to yourself.",
      IDEMPOTENCY_KEY_REQUIRED: "A valid Idempotency-Key header is required.",
      TOO_MANY_REQUESTS: "Too many requests. Please try again later.",
      RATE_LIMITED: "Too many requests. Please try again later.",
      RATE_LIMIT_EXCEEDED: "Rate limit exceeded.",
      INTERNAL_SERVER_ERROR: "Something went wrong. Please try again later.",
      DATABASE_ERROR: "A database error occurred.",
      RETRY_LATER: "The service is busy. Please try again.",
      UNKNOWN: "An unexpected error occurred.",
    } satisfies Record<ErrorCode, string>,
  },
};

export default en;
