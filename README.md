# .dotfiles

Personal development-environment configuration. Pi is the first managed
program; the repository is structured so shell, Git, and other tools can be
added later.

## Pi layout

```text
pi/.pi/agent/
├── settings.json
├── keybindings.json       # optional
├── AGENTS.md              # optional global instructions
├── extensions/
├── skills/
├── prompts/
└── themes/
```

The `pi` directory is a GNU Stow package. Its contents are linked into
`~/.pi/agent`, while credentials and runtime state remain on the machine.

## Install on a new machine

```bash
git clone git@github.com:louisschprs/.dotfiles.git ~/.dotfiles
cd ~/.dotfiles
./bootstrap.sh
```

The script installs GNU Stow (via `apt` or Homebrew) and Pi when they are
missing, then links the configuration. Use `--skip-install` when the tools are
already managed elsewhere, or `--skip-pi` to link the configuration without
installing Pi.

If Pi already has a local configuration, explicitly adopt only the files in
this repository and review the result before committing:

```bash
./bootstrap.sh --adopt
git diff -- pi
```

## Daily workflow

```bash
cd ~/.dotfiles
git pull --rebase
./bootstrap.sh
git add .
git commit -m "Update Pi configuration"
git push
```

Run `/reload` inside Pi after changing extensions, skills, prompts, themes,
keybindings, or context files.

## Role-separated Orca tools

`pi/.pi/agent/extensions/orca/index.ts` exposes a structured Orca tool, not a
shell passthrough. It fails closed unless the Pi process has both the Orca
runtime environment and an explicit `PI_ORCA_ROLE` value:

- `PI_ORCA_ROLE=reviewer` registers only `orca_review` (`send`, `ask`, and a
  single `worker_done` report).
- `PI_ORCA_ROLE=orchestrator` registers only `orca_orchestrate` (status, Run/task/worker
  lifecycle, messages, bounded waits, dispatch inspection, and decision gates).
- Any missing or unknown role registers neither tool.
- At session start both roles remove `bash`; reviewer also removes `edit`,
  `write`, and `orca_orchestrate`, while orchestrator removes `orca_review`.

Set the role in the agent's launch environment, then use a tool allowlist that
does not include `bash`:

```bash
PI_ORCA_ROLE=reviewer pi --tools read,grep,find,ls,orca_review
PI_ORCA_ROLE=orchestrator pi --tools read,grep,find,ls,orca_orchestrate
```

The extension invokes the resolved Orca executable with an argument array and
never accepts `command`, terminal, browser, or raw worktree execution input.
The package checkout remains under ignored Pi runtime state; only this
extension and its configuration are tracked here.

## Tracked and ignored state

Tracked files are configuration and hand-written resources. The repository
ignores Pi credentials and machine state, including `auth.json`, sessions,
`trust.json`, `models-store.json`, package checkouts under `git/` and `npm/`,
and the generated `bin/` directory. Never commit API keys or OAuth tokens.
Review `models.json` before tracking it because custom provider definitions can
contain credentials.

## Pi package support

`package.json` exposes the resource directories as a Pi package. On a machine
where the resources are loaded through Pi's package manager instead of the
stowed resource directories, install it with:

```bash
pi install git:git@github.com:louisschprs/.dotfiles.git
```

The package contains extensions, skills, prompts, and themes; settings and
keybindings still belong to the dotfiles/Stow setup. Avoid enabling both
package-loaded and stowed copies of the same resources.
