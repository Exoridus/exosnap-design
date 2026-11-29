import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { Dialog } from '../../components';

/** Native Editor dialogs belong to the window overlay, including dialogs opened by a side panel. */
export function EditorDialog(props: ComponentProps<typeof Dialog>) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setHost(anchor.current?.closest<HTMLElement>('.editor-zones') ?? null);
  }, []);
  return (
    <>
      <span ref={anchor} hidden />
      {host ? (
        createPortal(
          <div className="editor-portal">
            <Dialog {...props} />
          </div>,
          host,
        )
      ) : (
        <Dialog {...props} />
      )}
    </>
  );
}
