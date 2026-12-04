import { timestampDate } from "@bufbuild/protobuf/wkt";
import { BellIcon, CheckIcon, FileTextIcon, TrashIcon, XIcon } from "@/components/icons";
import useNavigateTo from "@/hooks/useNavigateTo";
import { useArchiveNotification, useDeleteNotification } from "@/hooks/useUserQueries";
import { handleError } from "@/lib/error";
import { showErrorToast, toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { UserNotification, UserNotification_Status } from "@/types/proto/api/user_service_pb";
import { useTranslate } from "@/utils/i18n";

interface Props {
  notification: UserNotification;
}

function MemoReminderMessage({ notification }: Props) {
  const t = useTranslate();
  const archiveNotification = useArchiveNotification();
  const deleteNotification = useDeleteNotification();
  const navigateTo = useNavigateTo();
  const payload = notification.payload?.case === "memoReminder" ? notification.payload.value : undefined;

  const handleArchive = async (silence = false) => {
    try {
      await archiveNotification.mutateAsync(notification.name);
      if (!silence) toast.add({ title: t("message.archived-successfully"), type: "success" });
    } catch (error) {
      handleError(error, showErrorToast, { context: "Archive memo reminder" });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteNotification.mutateAsync(notification.name);
      toast.add({ title: t("message.deleted-successfully"), type: "success" });
    } catch (error) {
      handleError(error, showErrorToast, { context: "Delete memo reminder notification" });
    }
  };

  if (!payload) {
    return (
      <div className="w-full px-5 py-4 border-b border-mu-line/60 last:border-b-0 group">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-mu-danger-soft flex items-center justify-center shrink-0">
              <XIcon className="mu-icon text-mu-danger" />
            </div>
            <span className="mu-label text-mu-danger/80">{t("inbox.failed-to-load")}</span>
          </div>
          <button onClick={handleDelete} className="p-1.5 hover:bg-mu-danger-soft rounded-mu-lg" title={t("common.delete")}>
            <TrashIcon className="mu-icon text-mu-danger/70" />
          </button>
        </div>
      </div>
    );
  }

  const isUnread = notification.status === UserNotification_Status.UNREAD;
  const createdAt = notification.createTime ? timestampDate(notification.createTime) : undefined;
  const handleNavigate = async () => {
    navigateTo(`/${payload.memo}`);
    if (isUnread) await handleArchive(true);
  };

  return (
    <div
      className={cn(
        "w-full px-5 py-4 border-b border-mu-line/60 last:border-b-0 group relative",
        isUnread ? "bg-mu-primary/[0.03] hover:bg-mu-primary/[0.05]" : "hover:bg-mu-hover",
      )}
    >
      {isUnread && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-mu-primary to-mu-primary/60" />}
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
            isUnread ? "bg-mu-primary text-mu-on-primary" : "bg-mu-well text-mu-text-secondary",
          )}
        >
          <BellIcon className="mu-icon" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="mu-label text-mu-text/95">{t("inbox.reminder-title")}</span>
              <span className="mu-caption text-mu-text-secondary/60">
                {createdAt &&
                  t("common.date-at-time", {
                    date: createdAt.toLocaleDateString([], { month: "short", day: "numeric" }),
                    time: createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                  })}
              </span>
            </div>
            {isUnread ? (
              <button
                onClick={() => handleArchive()}
                className="p-1.5 hover:bg-mu-primary/10 rounded-mu-lg opacity-0 group-hover:opacity-100"
                title={t("common.archive")}
              >
                <CheckIcon className="mu-icon text-mu-text-secondary hover:text-mu-primary" />
              </button>
            ) : (
              <button
                onClick={handleDelete}
                className="p-1.5 hover:bg-mu-danger-soft rounded-mu-lg opacity-0 group-hover:opacity-100"
                title={t("common.delete")}
              >
                <TrashIcon className="mu-icon text-mu-text-secondary hover:text-mu-danger" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleNavigate}
            className="w-full p-2 text-left sm:p-3 rounded-mu-lg bg-mu-well/50 hover:bg-mu-hover cursor-pointer border border-mu-edge transition-colors group/reminder mu-focus focus-visible:border-mu-focus"
          >
            <div className="flex items-start gap-2">
              <FileTextIcon className="mu-icon mt-0.5 shrink-0 text-mu-primary" />
              <p className="mu-body text-mu-text/90 line-clamp-2">
                {payload.memoSnippet || <span className="italic text-mu-text-secondary/50">{t("inbox.empty-memo")}</span>}
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

export default MemoReminderMessage;
