import { router } from 'expo-router';
import { Text } from 'react-native';

import { TextButton } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { Page } from '@/components/page';

// The form is built in section 5 of the plan.
export default function AddEntry() {
  return (
    <Page title="Add entry" action={<TextButton label="Cancel" onPress={() => router.back()} />}>
      <GlassCard>
        <Text className="font-body text-base text-ink">Adding entries is not ready yet.</Text>
      </GlassCard>
    </Page>
  );
}
