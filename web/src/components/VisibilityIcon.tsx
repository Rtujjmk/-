import { cn } from "@/lib/utils";
import type { Visibility } from "@/types/proto/api/zam_service_pb";
import { getVisibilityOption } from "@/utils/zam";

interface Props {
  visibility: Visibility;
  className?: string;
}

const VisibilityIcon = (props: Props) => {
  const { className, visibility } = props;
  const VIcon = getVisibilityOption(visibility)?.icon;

  if (!VIcon) {
    return null;
  }

  return <VIcon className={cn("mu-icon text-mu-text-secondary", className)} />;
};

export default VisibilityIcon;
