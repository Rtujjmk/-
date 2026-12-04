package api

import (
	"context"
	"time"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"google.golang.org/protobuf/types/known/emptypb"
	"google.golang.org/protobuf/types/known/timestamppb"

	"github.com/usememos/memos/internal/ratelimit"
	apipb "github.com/usememos/memos/proto/gen/api"
	"github.com/usememos/memos/store"
)

func (s *APIService) GetMemoReminder(ctx context.Context, request *apipb.GetMemoReminderRequest) (*apipb.MemoReminder, error) {
	memo, user, err := s.resolveMemoReminderRequest(ctx, request.GetName())
	if err != nil {
		return nil, err
	}
	reminder, err := s.Store.GetMemoReminder(ctx, memo.ID, user.ID)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get memo reminder: %v", err)
	}
	return convertMemoReminder(memo, reminder), nil
}

func (s *APIService) SetMemoReminder(ctx context.Context, request *apipb.SetMemoReminderRequest) (*apipb.MemoReminder, error) {
	if request.GetRemindTime() == nil {
		return nil, status.Error(codes.InvalidArgument, "remind_time is required")
	}
	if err := request.GetRemindTime().CheckValid(); err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "invalid remind_time: %v", err)
	}
	remindAt := request.GetRemindTime().AsTime()
	if !remindAt.After(time.Now()) {
		return nil, status.Error(codes.InvalidArgument, "remind_time must be in the future")
	}

	memo, user, err := s.resolveMemoReminderRequest(ctx, request.GetName())
	if err != nil {
		return nil, err
	}
	if err := s.throttleAndCharge(ratelimit.ScopeWriteUser, userKey(user.ID), 1); err != nil {
		return nil, err
	}

	reminder, err := s.Store.UpsertMemoReminder(ctx, &store.MemoReminder{
		MemoID:   memo.ID,
		UserID:   user.ID,
		RemindTs: remindAt.Unix(),
	})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to save memo reminder: %v", err)
	}
	return convertMemoReminder(memo, reminder), nil
}

func (s *APIService) DeleteMemoReminder(ctx context.Context, request *apipb.DeleteMemoReminderRequest) (*emptypb.Empty, error) {
	memo, user, err := s.resolveMemoReminderRequest(ctx, request.GetName())
	if err != nil {
		return nil, err
	}
	if err := s.throttleAndCharge(ratelimit.ScopeWriteUser, userKey(user.ID), 1); err != nil {
		return nil, err
	}
	if err := s.Store.DeleteMemoReminder(ctx, memo.ID, user.ID); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to delete memo reminder: %v", err)
	}
	return &emptypb.Empty{}, nil
}

func (s *APIService) resolveMemoReminderRequest(ctx context.Context, name string) (*store.Memo, *store.User, error) {
	user, err := s.fetchCurrentUser(ctx)
	if err != nil {
		return nil, nil, status.Errorf(codes.Internal, "failed to get current user")
	}
	if user == nil {
		return nil, nil, status.Error(codes.Unauthenticated, "user not authenticated")
	}
	memoUID, err := ExtractMemoUIDFromName(name)
	if err != nil {
		return nil, nil, status.Errorf(codes.InvalidArgument, "invalid memo name: %v", err)
	}
	memo, err := s.Store.GetMemo(ctx, &store.FindMemo{UID: &memoUID})
	if err != nil {
		return nil, nil, status.Errorf(codes.Internal, "failed to get memo: %v", err)
	}
	if memo == nil {
		return nil, nil, status.Error(codes.NotFound, "memo not found")
	}
	if err := s.checkMemoReadAccess(ctx, memo); err != nil {
		return nil, nil, err
	}
	return memo, user, nil
}

func convertMemoReminder(memo *store.Memo, reminder *store.MemoReminder) *apipb.MemoReminder {
	message := &apipb.MemoReminder{
		Memo: buildMemoName(memo.UID),
	}
	if reminder == nil {
		return message
	}
	message.RemindTime = timestamppb.New(time.Unix(reminder.RemindTs, 0))
	message.Delivered = reminder.DeliveredTs.Valid
	return message
}
