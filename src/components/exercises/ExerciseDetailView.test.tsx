import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { createCustomExercise } from '@/db/customExercises';
import { exercises } from '@/db/schema';
import { getLocalSettings } from '@/db/settings';
import { EMPTY_CUSTOM_EXERCISE } from '@/lib/exercises';
import { createTestDatabase } from '@/testing/database';
import { addTestLibrary } from '@/testing/exercises';
import { renderWithDatabase } from '@/testing/render';
import { swipe } from '@/testing/swipe';
import ExerciseDetailView from './ExerciseDetailView';

const navigation = vi.hoisted(() => ({ params: new URLSearchParams(), push: vi.fn() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => navigation.params,
  useRouter: () => ({ push: navigation.push }),
}));

beforeEach(() => {
  navigation.params = new URLSearchParams();
  navigation.push.mockReset();
});

async function setup(name: 'curl' | 'press', exerciseImages = true) {
  const { db } = await createTestDatabase();
  const ids = await addTestLibrary(db);
  navigation.params = new URLSearchParams({ id: ids[name] });
  return renderWithDatabase(<ExerciseDetailView />, { db, settings: { features: { exerciseImages } } });
}

const openTab = async (user: { click: (element: Element) => Promise<void> }, name: string) =>
  user.click(await screen.findByRole('tab', { name }));

// The sideways offset of the tab panel now, in px (0 when it sits in place).
const panelOffset = () => {
  const match = /translate3d\((-?[\d.]+)px/.exec(screen.getByRole('tabpanel').style.transform);
  return match ? Number(match[1]) : 0;
};
// Waits until the new panel has come to rest, as a finger would before the next swipe.
const settled = () => vi.waitFor(() => expect(panelOffset()).toBe(0), { timeout: 3000 });

describe('ExerciseDetailView', () => {
  test('change tabs with a sideways swipe, stopping at the last tab (decision 052)', async () => {
    await setup('curl');
    const heading = await screen.findByRole('heading', { name: 'Barbell Curl' });

    swipe(heading, 300, 100);
    expect(screen.getByRole('tab', { name: 'About' })).toHaveAttribute('aria-selected', 'true');
    await settled();
    swipe(heading, 300, 100);
    await settled();
    swipe(heading, 300, 100);
    expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
    await settled();
    swipe(heading, 100, 300);
    expect(screen.getByRole('tab', { name: 'About' })).toHaveAttribute('aria-selected', 'true');
  });

  test('bring the new tab in from the side it comes from (decision 052)', async () => {
    const { user } = await setup('curl');
    const heading = await screen.findByRole('heading', { name: 'Barbell Curl' });
    expect(panelOffset()).toBe(0);

    swipe(heading, 300, 100);
    expect(panelOffset()).toBeGreaterThan(0);
    await openTab(user, 'Progress');
    expect(panelOffset()).toBeLessThan(0);
    await openTab(user, 'Notes');
    expect(panelOffset()).toBeGreaterThan(0);
  });

  test('move the panel with the finger, and less and less past the last tab (decision 052)', async () => {
    const { user } = await setup('curl');
    const heading = await screen.findByRole('heading', { name: 'Barbell Curl' });

    // The finger moves 10 px before the swipe locks sideways, then the panel follows it 1:1.
    fireEvent.touchStart(heading, { touches: [{ clientX: 300, clientY: 300 }] });
    fireEvent.touchMove(heading, { touches: [{ clientX: 220, clientY: 302 }] });
    expect(panelOffset()).toBe(-70);
    fireEvent.touchCancel(heading);

    await openTab(user, 'Notes');
    fireEvent.touchStart(heading, { touches: [{ clientX: 300, clientY: 300 }] });
    fireEvent.touchMove(heading, { touches: [{ clientX: 100, clientY: 300 }] });
    expect(panelOffset()).toBeLessThan(0);
    expect(panelOffset()).toBeGreaterThan(-190);
    fireEvent.touchEnd(heading, { changedTouches: [{ clientX: 100, clientY: 300 }] });
    expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
  });

  test('catch a panel while it comes in, where it is, instead of letting it finish (decision 052)', async () => {
    await setup('curl');
    const heading = await screen.findByRole('heading', { name: 'Barbell Curl' });

    swipe(heading, 300, 100);
    await vi.waitFor(() => expect(panelOffset()).toBeLessThan(500));
    fireEvent.touchStart(heading, { touches: [{ clientX: 200, clientY: 300 }] });
    const caught = panelOffset();
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(caught).toBeGreaterThan(0);
    expect(panelOffset()).toBe(caught);
    fireEvent.touchEnd(heading, { changedTouches: [{ clientX: 200, clientY: 300 }] });
    await settled();
  });

  test('keep the tab after a short, slow drag', async () => {
    await setup('curl');
    const heading = await screen.findByRole('heading', { name: 'Barbell Curl' });

    swipe(heading, 300, 240, { ms: 600 });

    expect(screen.getByRole('tab', { name: 'Progress' })).toHaveAttribute('aria-selected', 'true');
  });

  test('leave a swipe that starts in a text field to the field', async () => {
    const { user } = await setup('curl');
    await openTab(user, 'Notes');

    swipe(await screen.findByRole('textbox', { name: /notes/i }), 100, 300);

    expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
  });

  test('start on Progress, and show notes and units on the Notes tab', async () => {
    const { user } = await setup('curl');

    expect(await screen.findByRole('tab', { name: 'Progress' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('No sets yet.')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();

    await openTab(user, 'Notes');
    expect(screen.getByRole('textbox', { name: 'Notes' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Weight unit' })).toBeInTheDocument();
  });

  test('show the exercise with images, muscle groups and instructions on About', async () => {
    const { user } = await setup('curl');

    expect(await screen.findByRole('heading', { name: 'Barbell Curl' })).toBeInTheDocument();
    expect(screen.getByText('Strength · Barbell')).toBeInTheDocument();
    await openTab(user, 'About');
    expect(screen.getByRole('img', { name: 'Barbell Curl, image 1' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Barbell Curl, image 2' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Photos' })).not.toBeInTheDocument();
    expect(screen.getByText('Primary muscle groups:').parentElement).toHaveTextContent('Biceps');
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Stand up straight.',
      'Curl the bar.',
    ]);
    expect(screen.getByRole('link', { name: 'Back to exercises' })).toHaveAttribute('href', '/exercises');
  });

  test('go back to the exercise browser with the filters it was opened from', async () => {
    const { db } = await createTestDatabase();
    const ids = await addTestLibrary(db);
    navigation.params = new URLSearchParams({ id: ids.curl, back: '/exercises?muscle=g1' });
    await renderWithDatabase(<ExerciseDetailView />, { db });

    expect(await screen.findByRole('link', { name: 'Back to exercises' })).toHaveAttribute('href', '/exercises?muscle=g1');
  });

  test('go back to the exercise browser when the back address is somewhere else', async () => {
    const { db } = await createTestDatabase();
    const ids = await addTestLibrary(db);
    navigation.params = new URLSearchParams({ id: ids.curl, back: '/settings' });
    await renderWithDatabase(<ExerciseDetailView />, { db });

    expect(await screen.findByRole('link', { name: 'Back to exercises' })).toHaveAttribute('href', '/exercises');
  });

  test('show secondary muscle groups', async () => {
    const { user } = await setup('press');
    await openTab(user, 'About');

    expect(await screen.findByText('Secondary muscle groups:')).toBeInTheDocument();
    expect(screen.getByText('Secondary muscle groups:').parentElement).toHaveTextContent('Biceps');
    expect(screen.queryByRole('heading', { name: 'Instructions' })).not.toBeInTheDocument();
  });

  test('hide images when the exerciseImages toggle is off', async () => {
    const { user } = await setup('curl', false);

    expect(await screen.findByRole('heading', { name: 'Barbell Curl' })).toBeInTheDocument();
    await openTab(user, 'About');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Instructions' })).toBeInTheDocument();
  });

  test('offer no Edit or Delete for a library exercise', async () => {
    const { user } = await setup('curl');

    await screen.findByRole('heading', { name: 'Barbell Curl' });
    await openTab(user, 'About');
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete exercise' })).not.toBeInTheDocument();
  });

  test('edit and delete a custom exercise', async () => {
    const { db } = await createTestDatabase();
    const { userId } = await getLocalSettings(db);
    const id = await createCustomExercise(db, userId, { ...EMPTY_CUSTOM_EXERCISE, name: 'Band Curl' });
    navigation.params = new URLSearchParams({ id });
    const { user } = await renderWithDatabase(<ExerciseDetailView />, { db });

    expect(await screen.findByText(/Custom exercise · Strength/)).toBeInTheDocument();
    await openTab(user, 'About');
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', `/exercises/edit?id=${id}`);
    await user.click(screen.getByRole('button', { name: 'Delete exercise' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    const [row] = await db.select().from(exercises).where(eq(exercises.id, id));
    expect(row.deletedAt).not.toBeNull();
    expect(navigation.push).toHaveBeenCalledWith('/exercises');
  });

  test('say so when the exercise does not exist', async () => {
    navigation.params = new URLSearchParams({ id: 'unknown' });
    await renderWithDatabase(<ExerciseDetailView />);

    expect(await screen.findByText('This exercise does not exist.')).toBeInTheDocument();
  });

  test('show Photos with take and choose for a custom exercise, but not for a library exercise', async () => {
    const { db } = await createTestDatabase();
    const { userId } = await getLocalSettings(db);
    const id = await createCustomExercise(db, userId, { ...EMPTY_CUSTOM_EXERCISE, name: 'Cable Thing' });
    navigation.params = new URLSearchParams({ id });
    const { user } = await renderWithDatabase(<ExerciseDetailView />, { db });

    await openTab(user, 'About');
    expect(await screen.findByRole('region', { name: 'Photos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Take photo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose photo' })).toBeInTheDocument();
  });

  test('hide Photos when exercise images are off', async () => {
    const { db } = await createTestDatabase();
    const { userId } = await getLocalSettings(db);
    const id = await createCustomExercise(db, userId, { ...EMPTY_CUSTOM_EXERCISE, name: 'Cable Thing' });
    navigation.params = new URLSearchParams({ id });
    const { user } = await renderWithDatabase(<ExerciseDetailView />, { db, settings: { features: { exerciseImages: false } } });

    expect(await screen.findByRole('heading', { name: 'Cable Thing' })).toBeInTheDocument();
    await openTab(user, 'About');
    expect(screen.queryByRole('region', { name: 'Photos' })).not.toBeInTheDocument();
  });
});
