package sqlite

import (
	"context"
	"database/sql"

	"github.com/pkg/errors"

	"github.com/usememos/memos/store"
)

func (d *DB) GetMemoReminder(ctx context.Context, memoID, userID int32) (*store.MemoReminder, error) {
	reminder := &store.MemoReminder{}
	err := d.db.QueryRowContext(ctx, `SELECT id, memo_id, user_id, remind_ts, delivered_ts
		FROM memo_reminder WHERE memo_id = ? AND user_id = ?`, memoID, userID).Scan(
		&reminder.ID, &reminder.MemoID, &reminder.UserID, &reminder.RemindTs, &reminder.DeliveredTs)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, errors.Wrap(err, "failed to get memo reminder")
	}
	return reminder, nil
}

func (d *DB) UpsertMemoReminder(ctx context.Context, reminder *store.MemoReminder) (*store.MemoReminder, error) {
	_, err := d.db.ExecContext(ctx, `INSERT INTO memo_reminder (memo_id, user_id, remind_ts)
		VALUES (?, ?, ?)
		ON CONFLICT (memo_id, user_id) DO UPDATE SET
			remind_ts = excluded.remind_ts,
			delivered_ts = NULL,
			updated_ts = strftime('%s', 'now')`,
		reminder.MemoID, reminder.UserID, reminder.RemindTs)
	if err != nil {
		return nil, errors.Wrap(err, "failed to save memo reminder")
	}
	return d.GetMemoReminder(ctx, reminder.MemoID, reminder.UserID)
}

func (d *DB) DeleteMemoReminder(ctx context.Context, memoID, userID int32) error {
	if _, err := d.db.ExecContext(ctx, "DELETE FROM memo_reminder WHERE memo_id = ? AND user_id = ?", memoID, userID); err != nil {
		return errors.Wrap(err, "failed to delete memo reminder")
	}
	return nil
}

func (d *DB) DeliverDueMemoReminders(ctx context.Context, now int64, limit int) (int, error) {
	tx, err := d.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, errors.Wrap(err, "failed to start memo reminder delivery transaction")
	}
	defer func() { _ = tx.Rollback() }()

	rows, err := tx.QueryContext(ctx, `SELECT id, memo_id, user_id, remind_ts FROM memo_reminder
		WHERE delivered_ts IS NULL AND remind_ts <= ? ORDER BY remind_ts LIMIT ?`, now, limit)
	if err != nil {
		return 0, errors.Wrap(err, "failed to list due memo reminders")
	}
	reminders := []*store.MemoReminder{}
	for rows.Next() {
		reminder := &store.MemoReminder{}
		if err := rows.Scan(&reminder.ID, &reminder.MemoID, &reminder.UserID, &reminder.RemindTs); err != nil {
			_ = rows.Close()
			return 0, errors.Wrap(err, "failed to read due memo reminder")
		}
		reminders = append(reminders, reminder)
	}
	if err := rows.Err(); err != nil {
		_ = rows.Close()
		return 0, errors.Wrap(err, "failed to read due memo reminders")
	}
	if err := rows.Close(); err != nil {
		return 0, errors.Wrap(err, "failed to close due memo reminder rows")
	}

	for _, reminder := range reminders {
		message, err := store.MarshalMemoReminderInboxMessage(reminder)
		if err != nil {
			return 0, err
		}
		if _, err := tx.ExecContext(ctx, `INSERT INTO inbox (sender_id, receiver_id, status, message)
			VALUES (?, ?, 'UNREAD', ?)`, reminder.UserID, reminder.UserID, message); err != nil {
			return 0, errors.Wrap(err, "failed to create memo reminder notification")
		}
		if _, err := tx.ExecContext(ctx, `UPDATE memo_reminder SET delivered_ts = ?, updated_ts = ?
			WHERE id = ? AND delivered_ts IS NULL`, now, now, reminder.ID); err != nil {
			return 0, errors.Wrap(err, "failed to mark memo reminder delivered")
		}
	}
	if err := tx.Commit(); err != nil {
		return 0, errors.Wrap(err, "failed to commit memo reminder delivery")
	}
	return len(reminders), nil
}
