import { source } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';
import { hasAccess } from '@/lib/access-server';
import { lockedCount, publicTree } from '@/lib/public-tree';
import { UnlockCard } from '@/components/docs/unlock-card';

export default async function Layout({ children }: LayoutProps<'/docs'>) {
  const tree = source.getPageTree();
  // Without the code, only the public preview is listed (locked pages redirect to /access anyway).
  if (await hasAccess()) {
    return (
      <DocsLayout tree={tree} {...baseOptions()}>
        {children}
      </DocsLayout>
    );
  }
  return (
    <DocsLayout tree={publicTree(tree)} sidebar={{ banner: <UnlockCard locked={lockedCount(tree)} /> }} {...baseOptions()}>
      {children}
    </DocsLayout>
  );
}
