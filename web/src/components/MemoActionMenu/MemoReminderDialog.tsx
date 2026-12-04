import { timestampDate } from "@bufbuild/protobuf/wkt";
import { Button, Dialog, Field, Input } from "@usememos/ui";
import { useEffect, useState } from "react";
import { useDeleteMemoReminder, useMemoReminder, useSetMemoReminder } from "@/hooks/useMemoQueries";
import { handleError } from "@/lib/error";
import { showErrorToast } from "@/lib/toast";
import type { Memo } from "@/types/proto/api/memo_service_pb";
import { useTranslate } from "@/utils/i18n";

interface Props {
  memo: Memo;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatLocalDateTime(date: Date): string {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function MemoReminderDialog({ memo, open, onOpenChange }: Props) {
  const t = useTranslate();
  const reminderQuery = useMemoReminder(memo.name, { enabled: open });
  const setReminder = useSetMemoReminder();
  const deleteReminder = useDeleteMemoReminder();
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);
  const reminder = reminderQuery.data;

  useEffect(() => {
    if (!open || reminderQuery.isPending || reminderQuery.isError) return;
    const remindTime = reminder?.remindTime ? timestampDate(reminder.remindTime) : new Date(Date.now() + 60 * 60 * 1000);
    setValue(formatLocalDateTime(remindTime));
    setInvalid(false);
  }, [open, reminder, reminderQuery.isError, reminderQuery.isPending]);

  useEffect(() => {
    if (reminderQuery.error) {
      handleError(reminderQuery.error, showErrorToast, { context: "Load memo reminder" });
    }
  }, [reminderQuery.error]);

  const handleSave = async () => {
    const remindTime = value ? new Date(value) : undefined;
    if (!remindTime || Number.isNaN(remindTime.getTime()) || remindTime.getTime() <= Date.now()) {
      setInvalid(true);
      return;
    }
    try {
      await setReminder.mutateAsync({ name: memo.name, remindTime });
      onOpenChange(false);
    } catch (error) {
      handleError(error, showErrorToast, { context: "Set memo reminder" });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteReminder.mutateAsync(memo.name);
      onOpenChange(false);
    } catch (error) {
      handleError(error, showErrorToast, { context: "Delete memo reminder" });
    }
  };

  const busy = reminderQuery.isPending || setReminder.isPending || deleteReminder.isPending;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Popup closeLabel={t("common.close")}>
        <Dialog.Title>{t("inbox.reminder-title")}</Dialog.Title>
        <Field.Root invalid={invalid}>
          <Field.Label>{t("inbox.reminder-time")}</Field.Label>
          <Input
            type="datetime-local"
            min={formatLocalDateTime(new Date())}
            value={value}
            disabled={busy || reminderQuery.isError}
            onChange={(event) => {
              setValue(event.target.value);
              setInvalid(false);
            }}
          />
          {invalid && <Field.Error match>{t("inbox.reminder-future-required")}</Field.Error>}
        </Field.Root>
        <Dialog.Footer>
          {reminder?.remindTime && (
            <Button variant="ghost" disabled={busy} onClick={handleDelete}>
              {t("inbox.cancel-reminder")}
            </Button>
          )}
          <Button variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button variant="primary" disabled={busy || reminderQuery.isError} onClick={handleSave}>
            {t("common.save")}
          </Button>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  );
}

export default MemoReminderDialog;
