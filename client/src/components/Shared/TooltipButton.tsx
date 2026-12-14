import type { MouseEventHandler, ReactNode } from 'react';
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap';
import type { Placement } from 'react-bootstrap/types';

export interface TooltipButtonProps {
  placement?: Placement;
  showDelay?: number;
  hideDelay?: number;
  tooltip?: string;
  ariaLabel?: string;
  variant?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
  children: ReactNode;
}

export default function TooltipButton(props: TooltipButtonProps) {
  return (
    <OverlayTrigger
      placement={props.placement ?? 'top'}
      delay={{ show: props.showDelay ?? 100, hide: props.hideDelay ?? 100 }}
      overlay={(overlayProps) => <Tooltip {...overlayProps}>{props.tooltip ?? ''}</Tooltip>}
    >
      <Button
        variant={props.variant ?? 'primary'}
        onClick={props.onClick}
        className={props.className ?? ''}
        aria-label={props.ariaLabel}
      >
        {props.children}
      </Button>
    </OverlayTrigger>
  );
}
