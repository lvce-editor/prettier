# builtin.prettier

## Settings

`prettier.useFileWatcher` defaults to `true`. On supported local filesystems,
Prettier watches configuration search directories and reuses discovery until a
configuration changes. Set it to `false` to look up configuration on every
format. Web hosts, virtual URIs and unavailable watchers use fresh lookups.

`prettier.formatSettingsJson` defaults to `true`. When enabled, Prettier formats the
user settings document (`app:///settings.json`) with two-space indentation. No
Prettier configuration file is looked up or applied to it. Set it to `false` to
leave that document unchanged. Other files, including workspace files named
`settings.json`, are not affected.

## Contributing

```sh
git clone git@github.com:lvce-editor/prettier.git &&
cd prettier &&
npm ci &&
npm test
```
