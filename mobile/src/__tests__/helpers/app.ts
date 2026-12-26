import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

type Name = string | RegExp;

const pressRole = (role: 'button' | 'radio' | 'tab', name: Name) =>
  act(async () => fireEvent.press(screen.getByRole(role, { name })));
export const press = (name: Name) => pressRole('button', name);
export const choose = (name: Name) => pressRole('radio', name);
export const openTab = (name: Name) => pressRole('tab', name);
export const type = (label: string, text: string) =>
  act(async () => fireEvent.changeText(screen.getByLabelText(label), text));

/** Presses a button in the last system dialog. */
export const answer = (text: string) =>
  act(async () => jest.mocked(Alert.alert).mock.lastCall![2]!.find((b) => b.text === text)!.onPress?.());
