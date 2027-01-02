# Contributing

Open an issue for the change, then create a topic branch and a pull request. Link the issue in the PR description, summarize the effect and include the checks you ran. Leave merges to the repository maintainer.

| Change | Start from and target | What to check |
| --- | --- | --- |
| Source, tests or documentation | `main` | Run the relevant checks. Forma and Rush Hour each have an `npm run check` command in their own directory. |
| Published website | `gh-pages` | Start a release branch from the current site. Preserve `.nojekyll`, `CNAME` with the site's own address, Forma at the root and Rush Hour under `rush-hour/`. Include the source commit in the PR. Verify both paths, and that neither page asks another address for anything. |

Keep the two histories separate. Only publish built website files on the release branch. Do not push directly to, force-push or delete either long-lived branch.

## Activating protection

The [branch ruleset](rulesets/protect-branches.json) is a configuration for a repository administrator to import. GitHub does not apply it automatically when this file is merged.

1. Download the JSON file. In **Settings → Rules → Rulesets**, choose **New ruleset → Import a ruleset** and select the file. If a matching ruleset already exists, review its settings before making changes.
2. Check that the target branches are exactly `main` and `gh-pages`. Verify **Restrict deletions**, **Block force pushes** and **Require a pull request before merging**. Set enforcement to **Active** and save.
3. Check the effective rules on each branch. A maintainer using GitHub CLI can run the read-only commands below. Both lists should contain `deletion`, `non_fast_forward` and `pull_request`.

```sh
gh api 'repos/{owner}/{repo}/rules/branches/main' --jq '.[].type'
gh api 'repos/{owner}/{repo}/rules/branches/gh-pages' --jq '.[].type'
```

The ruleset grants no bypasses and requires zero approving reviews so a sole maintainer can merge through a PR. Linking an issue is a contribution convention. The ruleset does not check for issue links.
