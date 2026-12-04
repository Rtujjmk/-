package test

import (
	"context"
	"testing"
	"time"

	"github.com/stretchr/testify/require"

	storepb "github.com/usememos/memos/proto/gen/store"
	"github.com/usememos/memos/store"
)

func TestMemoReminderDeliveryLifecycle(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	ts := NewTestingStore(ctx, t)
	defer ts.Close()

	user, err := createTestingHostUser(ctx, ts)
	require.NoError(t, err)
	memo, err := ts.CreateMemo(ctx, &store.Memo{
		UID: "memo-reminder-lifecycle", CreatorID: user.ID, Content: "remember this", Visibility: store.Private,
	})
	require.NoError(t, err)

	now := time.Now().Unix()
	reminder, err := ts.UpsertMemoReminder(ctx, &store.MemoReminder{
		MemoID: memo.ID, UserID: user.ID, RemindTs: now - 1,
	})
	require.NoError(t, err)
	require.False(t, reminder.DeliveredTs.Valid)

	delivered, err := ts.DeliverDueMemoReminders(ctx, now, 10)
	require.NoError(t, err)
	require.Equal(t, 1, delivered)
	reminder, err = ts.GetMemoReminder(ctx, memo.ID, user.ID)
	require.NoError(t, err)
	require.True(t, reminder.DeliveredTs.Valid)

	delivered, err = ts.DeliverDueMemoReminders(ctx, now, 10)
	require.NoError(t, err)
	require.Zero(t, delivered)
	inboxes, err := ts.ListInboxes(ctx, &store.FindInbox{ReceiverID: &user.ID})
	require.NoError(t, err)
	require.Len(t, inboxes, 1)
	require.Equal(t, user.ID, inboxes[0].SenderID)
	require.Equal(t, storepb.InboxMessage_MEMO_REMINDER, inboxes[0].Message.Type)
	require.Equal(t, memo.ID, inboxes[0].Message.GetMemoReminder().MemoId)

	rescheduled, err := ts.UpsertMemoReminder(ctx, &store.MemoReminder{
		MemoID: memo.ID, UserID: user.ID, RemindTs: now + 60,
	})
	require.NoError(t, err)
	require.Equal(t, reminder.ID, rescheduled.ID)
	require.False(t, rescheduled.DeliveredTs.Valid)
	delivered, err = ts.DeliverDueMemoReminders(ctx, now+60, 10)
	require.NoError(t, err)
	require.Equal(t, 1, delivered)

	require.NoError(t, ts.DeleteMemoReminder(ctx, memo.ID, user.ID))
	reminder, err = ts.GetMemoReminder(ctx, memo.ID, user.ID)
	require.NoError(t, err)
	require.Nil(t, reminder)
}

func TestDeletingMemoRemovesItsReminder(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	ts := NewTestingStore(ctx, t)
	defer ts.Close()

	user, err := createTestingHostUser(ctx, ts)
	require.NoError(t, err)
	memo, err := ts.CreateMemo(ctx, &store.Memo{
		UID: "memo-reminder-delete", CreatorID: user.ID, Content: "delete this", Visibility: store.Private,
	})
	require.NoError(t, err)
	_, err = ts.UpsertMemoReminder(ctx, &store.MemoReminder{
		MemoID: memo.ID, UserID: user.ID, RemindTs: time.Now().Unix() + 60,
	})
	require.NoError(t, err)

	_, err = ts.DeleteMemoWithPolicy(ctx, &store.DeleteMemoWithPolicy{MemoID: memo.ID, ActorUserID: user.ID})
	require.NoError(t, err)
	reminder, err := ts.GetMemoReminder(ctx, memo.ID, user.ID)
	require.NoError(t, err)
	require.Nil(t, reminder)
}
