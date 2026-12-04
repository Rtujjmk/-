package test

import (
	"context"
	"testing"
	"time"

	"github.com/stretchr/testify/require"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"google.golang.org/protobuf/types/known/timestamppb"

	apipb "github.com/usememos/memos/proto/gen/api"
	"github.com/usememos/memos/store"
)

func TestMemoReminderLifecycleAndNotification(t *testing.T) {
	ctx := context.Background()
	ts := NewTestService(t)
	defer ts.Cleanup()

	owner, err := ts.CreateRegularUser(ctx, "memo-reminder-owner")
	require.NoError(t, err)
	ownerCtx := ts.CreateUserContext(ctx, owner.ID)
	memo, err := ts.Service.CreateMemo(ownerCtx, &apipb.CreateMemoRequest{Memo: &apipb.Memo{
		Content: "remember this", Visibility: apipb.Visibility_PRIVATE,
	}})
	require.NoError(t, err)

	other, err := ts.CreateRegularUser(ctx, "memo-reminder-other")
	require.NoError(t, err)
	_, err = ts.Service.GetMemoReminder(ts.CreateUserContext(ctx, other.ID), &apipb.GetMemoReminderRequest{Name: memo.Name})
	require.Equal(t, codes.PermissionDenied, status.Code(err))

	remindTime := time.Now().Add(time.Hour)
	reminder, err := ts.Service.SetMemoReminder(ownerCtx, &apipb.SetMemoReminderRequest{
		Name: memo.Name, RemindTime: timestamppb.New(remindTime),
	})
	require.NoError(t, err)
	require.Equal(t, remindTime.Unix(), reminder.RemindTime.AsTime().Unix())
	require.False(t, reminder.Delivered)

	delivered, err := ts.Store.DeliverDueMemoReminders(ctx, remindTime.Unix()+1, 10)
	require.NoError(t, err)
	require.Equal(t, 1, delivered)
	notifications, err := ts.Service.ListUserNotifications(ownerCtx, &apipb.ListUserNotificationsRequest{
		Parent: "users/" + owner.Username,
	})
	require.NoError(t, err)
	require.Len(t, notifications.Notifications, 1)
	notification := notifications.Notifications[0]
	require.Equal(t, apipb.UserNotification_MEMO_REMINDER, notification.Type)
	require.Equal(t, memo.Name, notification.GetMemoReminder().Memo)
	require.Equal(t, "remember this", notification.GetMemoReminder().MemoSnippet)

	_, err = ts.Service.DeleteMemoReminder(ownerCtx, &apipb.DeleteMemoReminderRequest{Name: memo.Name})
	require.NoError(t, err)
	reminder, err = ts.Service.GetMemoReminder(ownerCtx, &apipb.GetMemoReminderRequest{Name: memo.Name})
	require.NoError(t, err)
	require.Nil(t, reminder.RemindTime)
}

func TestSetMemoReminderRequiresFutureTimestamp(t *testing.T) {
	ctx := context.Background()
	ts := NewTestService(t)
	defer ts.Cleanup()

	owner, err := ts.CreateRegularUser(ctx, "memo-reminder-invalid-owner")
	require.NoError(t, err)
	ownerCtx := ts.CreateUserContext(ctx, owner.ID)
	memo, err := ts.Service.CreateMemo(ownerCtx, &apipb.CreateMemoRequest{Memo: &apipb.Memo{
		Content: "reminder validation", Visibility: apipb.Visibility_PRIVATE,
	}})
	require.NoError(t, err)

	_, err = ts.Service.SetMemoReminder(ownerCtx, &apipb.SetMemoReminderRequest{Name: memo.Name})
	require.Equal(t, codes.InvalidArgument, status.Code(err))
	_, err = ts.Service.SetMemoReminder(ownerCtx, &apipb.SetMemoReminderRequest{
		Name: memo.Name, RemindTime: timestamppb.New(time.Now().Add(-time.Minute)),
	})
	require.Equal(t, codes.InvalidArgument, status.Code(err))
}

func TestMemoReminderBelongsToCurrentUser(t *testing.T) {
	ctx := context.Background()
	ts := NewTestService(t)
	defer ts.Cleanup()

	owner, err := ts.CreateRegularUser(ctx, "memo-reminder-shared-owner")
	require.NoError(t, err)
	ownerCtx := ts.CreateUserContext(ctx, owner.ID)
	memo, err := ts.Service.CreateMemo(ownerCtx, &apipb.CreateMemoRequest{Memo: &apipb.Memo{
		Content: "shared reminder", Visibility: apipb.Visibility_PUBLIC,
	}})
	require.NoError(t, err)
	reader, err := ts.CreateRegularUser(ctx, "memo-reminder-reader")
	require.NoError(t, err)
	readerCtx := ts.CreateUserContext(ctx, reader.ID)

	_, err = ts.Service.SetMemoReminder(readerCtx, &apipb.SetMemoReminderRequest{
		Name: memo.Name, RemindTime: timestamppb.New(time.Now().Add(time.Hour)),
	})
	require.NoError(t, err)
	memoUID := memo.Name[len("memos/"):]
	storedMemo, err := ts.Store.GetMemo(ctx, &store.FindMemo{UID: &memoUID})
	require.NoError(t, err)
	require.NotNil(t, storedMemo)
	ownerReminder, err := ts.Store.GetMemoReminder(ctx, storedMemo.ID, owner.ID)
	require.NoError(t, err)
	require.Nil(t, ownerReminder)
	readerReminder, err := ts.Store.GetMemoReminder(ctx, storedMemo.ID, reader.ID)
	require.NoError(t, err)
	require.NotNil(t, readerReminder)
}
