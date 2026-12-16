import { describe, expect, it, vi } from "vitest";
import { LEDGER_BRANCH, SKIP_CI } from "@/lib/config/constants";
import { ensureLedgerBranch } from "@/lib/github/branch";
import type { GH } from "@/lib/github/client";

describe("ensureLedgerBranch", () => {
  it("creates a non-empty root tree when initialising the orphan ledger branch", async () => {
    const getRef = vi.fn().mockRejectedValue({ status: 404 });
    const createTree = vi.fn().mockResolvedValue({ data: { sha: "tree_sha_123" } });
    const createCommit = vi.fn().mockResolvedValue({ data: { sha: "commit_sha_123" } });
    const createRef = vi.fn().mockResolvedValue({ data: {} });

    const gh = {
      rest: {
        git: { getRef, createTree, createCommit, createRef },
      },
    } as unknown as GH;

    await ensureLedgerBranch(gh, { owner: "acme", repo: "app", fullName: "acme/app" });

    expect(createTree).toHaveBeenCalledTimes(1);
    const treeArg = createTree.mock.calls[0]?.[0] as {
      owner: string;
      repo: string;
      base_tree?: string;
      tree: Array<{ path: string; mode: string; type: string; content?: string }>;
    };
    expect(treeArg.base_tree).toBeUndefined();
    expect(treeArg.tree.length).toBeGreaterThan(0);
    expect(treeArg.tree[0]?.path).toBe(".kodex/README.md");

    expect(createCommit).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: "acme",
        repo: "app",
        tree: "tree_sha_123",
        parents: [],
        message: expect.stringContaining(SKIP_CI),
      }),
    );
    expect(createRef).toHaveBeenCalledWith({
      owner: "acme",
      repo: "app",
      ref: `refs/heads/${LEDGER_BRANCH}`,
      sha: "commit_sha_123",
    });
  });

  it("is a no-op when the orphan ledger branch already exists", async () => {
    const getRef = vi.fn().mockResolvedValue({ data: { object: { sha: "existing_sha" } } });
    const createTree = vi.fn();

    const gh = {
      rest: {
        git: { getRef, createTree },
      },
    } as unknown as GH;

    await ensureLedgerBranch(gh, { owner: "acme", repo: "app", fullName: "acme/app" });

    expect(getRef).toHaveBeenCalledTimes(1);
    expect(createTree).not.toHaveBeenCalled();
  });
});
