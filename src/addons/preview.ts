import { addons } from 'storybook/preview-api';
import {
  INSPECTOR_ACTION,
  INSPECTOR_STATE,
  type InspectorAction,
  type InspectorState,
} from './events';
/** Static API import lets Storybook bind its shared preview channel correctly. */
export function connectInspector(
  onAction: (action: InspectorAction) => void,
  state: () => InspectorState,
) {
  const channel = addons.getChannel();
  const publish = () => channel.emit(INSPECTOR_STATE, state());
  const receive = (action: InspectorAction) => {
    if (action?.type === 'request') publish();
    else onAction(action);
  };
  channel.on(INSPECTOR_ACTION, receive);
  publish();
  const timer = window.setInterval(publish, 500);
  return () => {
    channel.off(INSPECTOR_ACTION, receive);
    window.clearInterval(timer);
  };
}
