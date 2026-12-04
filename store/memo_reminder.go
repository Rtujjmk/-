package store

import (
	"context"
	"database/sql"

	"github.com/pkg/errors"
	"google.golang.org/protobuf/encoding/protojson"

	storepb "github.com/usememos/memos/proto/gen/store"
)

// MemoReminder is a user's personal reminder for a memo.
type MemoReminder struct {
	ID          int32
	MemoID      int32
	UserID      int32
	RemindTs    int64
	DeliveredTs sql.NullInt64
}

func (s *Store) GetMemoReminder(ctx context.Context, memoID, userID int32) (*MemoReminder, error) {
	if memoID <= 0 || userID <= 0 {
		return nil, errors.New("memo and user are required")
	}
	return s.driver.GetMemoReminder(ctx, memoID, userID)
}

func (s *Store) UpsertMemoReminder(ctx context.Context, reminder *MemoReminder) (*MemoReminder, error) {
	if reminder == nil || reminder.MemoID <= 0 || reminder.UserID <= 0 || reminder.RemindTs <= 0 {
		return nil, errors.New("valid memo reminder is required")
	}
	return s.driver.UpsertMemoReminder(ctx, reminder)
}

func (s *Store) DeleteMemoReminder(ctx context.Context, memoID, userID int32) error {
	if memoID <= 0 || userID <= 0 {
		return errors.New("memo and user are required")
	}
	return s.driver.DeleteMemoReminder(ctx, memoID, userID)
}

// DeliverDueMemoReminders creates inbox notifications and marks due reminders
// delivered in one transaction. Concurrent server instances cannot deliver a
// reminder more than once.
func (s *Store) DeliverDueMemoReminders(ctx context.Context, now int64, limit int) (int, error) {
	if now <= 0 || limit <= 0 {
		return 0, errors.New("valid delivery time and limit are required")
	}
	return s.driver.DeliverDueMemoReminders(ctx, now, limit)
}

// MarshalMemoReminderInboxMessage encodes the inbox payload for a due reminder.
func MarshalMemoReminderInboxMessage(reminder *MemoReminder) (string, error) {
	message, err := protojson.Marshal(&storepb.InboxMessage{
		Type: storepb.InboxMessage_MEMO_REMINDER,
		Payload: &storepb.InboxMessage_MemoReminder{
			MemoReminder: &storepb.InboxMessage_MemoReminderPayload{
				MemoId:     reminder.MemoID,
				RemindTime: reminder.RemindTs,
			},
		},
	})
	if err != nil {
		return "", errors.Wrap(err, "failed to marshal memo reminder notification")
	}
	return string(message), nil
}
