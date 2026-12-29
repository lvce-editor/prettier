import type { OffsetBasedEdit } from '../OffsetBasedEdit/OffsetBasedEdit.ts'
import * as MinimizeEdit from '../MinimizeEdit/MinimizeEdit.ts'

// The user settings document opened by the editor. Only this exact URI is special:
// workspace files named settings.json keep their normal formatting and config lookup.
export const Uri = 'app:///settings.json'

export const PreferenceKey = 'prettier.formatSettingsJson'

// Explicit so the result does not depend on any Prettier configuration file.
export const Options = {
  tabWidth: 2,
  useTabs: false,
} as const

export const isSettingsJsonUri = (uri: string): boolean => uri === Uri

// The preference defaults to enabled, so a missing or unreadable value still formats.
export const isEnabled = (value: unknown): boolean => value !== false

interface FormatSettingsJsonDependencies {
  readonly formatText: (uri: string, content: string, options: Record<string, unknown>) => Promise<string>
  readonly getPreference: (key: string) => Promise<unknown>
}

export const formatSettingsJson = async (
  uri: string,
  content: string,
  dependencies: FormatSettingsJsonDependencies,
): Promise<OffsetBasedEdit | undefined> => {
  let preference: unknown
  try {
    preference = await dependencies.getPreference(PreferenceKey)
  } catch {
    // Older hosts do not expose preferences to extensions.
    preference = undefined
  }
  if (!isEnabled(preference)) {
    return undefined
  }
  const formattedText = await dependencies.formatText(uri, content, { ...Options })
  return MinimizeEdit.minimizeEdit(content, formattedText)
}
