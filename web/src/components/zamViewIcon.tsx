import CustomIcon from "@/components/CustomIcon";
import { ParenthesesIcon } from "@/components/icons";
import type { MemoView_Icon } from "@/types/proto/api/user_service_pb";

const MemoViewIcon = ({ icon, className }: { icon?: MemoView_Icon; className?: string }) => (
  <CustomIcon icon={icon} className={className} fallback={ParenthesesIcon} />
);

export default MemoViewIcon;
