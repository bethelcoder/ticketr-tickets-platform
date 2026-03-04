// Time constants in milliseconds
export const DURATIONS = {
    TICKET_OFFER: 30 * 60 * 1000, // 30 minutes
} as const;

export const WAITING_LIST_STATUS = {
    WAITING: "waiting",
    OFFERED: "offered",
    PURCHASED: "purchased",
    EXPIRED: "expired",
} as const;

export const TICKET_STATUS = {
    VALID: "valid",
    USED: "used",
    REFUNDED: "refunded",
    CANCELLED: "cancelled",
} as const;

// Rate limiting config
export const RATE_LIMIT = {
    QUEUE_JOIN_MAX: 3,
    QUEUE_JOIN_WINDOW_MS: 30 * 60 * 1000, // 30 minutes
} as const;

// Platform financial config
export const PLATFORM = {
    SERVICE_FEE_CENTS: 500,  // R5 flat fee per paid ticket (added to buyer total)
    COMMISSION: 0.05,         // 5% deducted from seller revenue at payout time
} as const;

export type WaitingListStatus = (typeof WAITING_LIST_STATUS)[keyof typeof WAITING_LIST_STATUS];
export type TicketStatus = (typeof TICKET_STATUS)[keyof typeof TICKET_STATUS];
