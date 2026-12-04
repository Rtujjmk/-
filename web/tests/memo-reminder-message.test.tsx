import { create } from "@bufbuild/protobuf";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MemoReminderMessage from "@/components/Inbox/MemoReminderMessage";
import { UserNotification_Status, UserNotification_Type, UserNotificationSchema } from "@/types/proto/api/user_service_pb";

const state = vi.hoisted(() => ({
  archiveNotification: vi.fn(),
  deleteNotification: vi.fn(),
  navigateTo: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/lib/toast", () => ({
  toast: {
    add: (options: { title: string; type?: string }) => (options.type === "danger" ? state.toastError : state.toastSuccess)(options.title),
    close: vi.fn(),
  },
  showErrorToast: state.toastError,
}));

vi.mock("@/hooks/useNavigateTo", () => ({
  default: () => state.navigateTo,
}));

vi.mock("@/hooks/useUserQueries", () => ({
  useArchiveNotification: () => ({ mutateAsync: state.archiveNotification }),
  useDeleteNotification: () => ({ mutateAsync: state.deleteNotification }),
}));

vi.mock("@/utils/i18n", () => ({
  useTranslate: () => (key: string) => key,
}));

const createNotification = (status = UserNotification_Status.UNREAD) =>
  create(UserNotificationSchema, {
    name: "users/alice/notifications/7",
    status,
    type: UserNotification_Type.MEMO_REMINDER,
    payload: {
      case: "memoReminder",
      value: {
        memo: "memos/reminder-note",
        memoSnippet: "Remember this",
      },
    },
  });

describe("MemoReminderMessage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.archiveNotification.mockResolvedValue(undefined);
    state.deleteNotification.mockResolvedValue("users/alice/notifications/7");
  });

  it("opens the memo and archives an unread reminder", async () => {
    render(<MemoReminderMessage notification={createNotification()} />);

    expect(screen.getByText("inbox.reminder-title")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remember this" }));

    expect(state.navigateTo).toHaveBeenCalledWith("/memos/reminder-note");
    await waitFor(() => expect(state.archiveNotification).toHaveBeenCalledWith("users/alice/notifications/7"));
  });

  it("shows a removable error row when the reminder payload is missing", () => {
    const notification = create(UserNotificationSchema, {
      name: "users/alice/notifications/8",
      type: UserNotification_Type.MEMO_REMINDER,
      status: UserNotification_Status.UNREAD,
    });

    render(<MemoReminderMessage notification={notification} />);

    expect(screen.getByText("inbox.failed-to-load")).toBeInTheDocument();
    expect(screen.queryByText("inbox.reminder-title")).not.toBeInTheDocument();
  });
});
