type CodeCardCopyProps =
  | {
      copy: true;
      copyTooltip: string;
    }
  | {
      copy?: false;
      copyTooltip?: never;
    };

type CodeCardDownloadProps =
  | {
      download: true;
      downloadTooltip: string;
    }
  | {
      download?: false;
      downloadTooltip?: never;
    };

export type CodeCardProps = {
  value: string;
  title: string;
} & CodeCardCopyProps &
  CodeCardDownloadProps;
