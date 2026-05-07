# Fork Sync Notes

This project has been compared against `nsb53/VinylNowPlaying` for ideas worth folding upstream.

## nsb53 baseline reviewed

- Repository: https://github.com/nsb53/VinylNowPlaying
- Local tracking ref: `refs/remotes/nsb53/my-changes`
- Commit reviewed: `da79d55` (`Remove experimental v2 dashboard`)
- Fetched locally: 2026-05-07 13:41:21 -0400

Use this commit as the baseline when checking whether the fork has added new changes later:

```bash
git fetch https://github.com/nsb53/VinylNowPlaying.git my-changes:refs/remotes/nsb53/my-changes
git log --oneline da79d55..refs/remotes/nsb53/my-changes
git diff da79d55..refs/remotes/nsb53/my-changes
```

Notes from the first review: lightweight/status/control-page changes were good candidates to fold in; the spectrum analyzer should remain optional and disabled unless selected from the control page.
