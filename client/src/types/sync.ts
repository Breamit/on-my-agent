import type { MessageVO } from './message';
import type { SessionVO } from './session';

/** 拉取增量 VO */
export interface SyncPullVO {
  sessions: SessionVO[];
  messages: MessageVO[];
  deleted_session_ids: string[];
  deleted_message_ids: string[];
  next_since: string;
}

/** 推送本地变更 DTO */
export interface SyncPushDTO {
  sessions?: SessionVO[];
  messages?: MessageVO[];
}

/** 推送本地变更 VO */
export interface SyncPushVO {
  accepted_session_ids: string[];
  accepted_message_ids: string[];
  conflicts: string[];
}
