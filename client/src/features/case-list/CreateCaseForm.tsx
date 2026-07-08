import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCreateCase } from '@/hooks/useCaseMutations';

/**
 * Plain controlled form for now (no React Hook Form / Zod yet — that's a
 * later phase). Exists so POST /cases has a reachable caller from the UI;
 * without it CaseService.createCase would be dead code from the client's
 * perspective.
 */
export function CreateCaseForm({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reportedBy, setReportedBy] = useState('');
  const createCase = useCreateCase();

  const canSubmit = title.trim() && description.trim() && reportedBy.trim() && !createCase.isPending;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    createCase.mutate(
      { title: title.trim(), description: description.trim(), reportedBy: reportedBy.trim() },
      {
        onSuccess: () => {
          setTitle('');
          setDescription('');
          setReportedBy('');
          onCreated();
        },
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Report a new case</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="new-case-title">Title</Label>
            <Input
              id="new-case-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Loading bay slip"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-case-reportedBy">Reported by</Label>
            <Input
              id="new-case-reportedBy"
              value={reportedBy}
              onChange={(e) => setReportedBy(e.target.value)}
              placeholder="frontline@example.com"
              required
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="new-case-description">Description</Label>
            <Textarea
              id="new-case-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A worker slipped near the loading bay. No injury reported, but the area was wet and there was no warning sign."
              required
            />
          </div>
          {createCase.isError && (
            <p role="alert" className="text-sm text-destructive sm:col-span-2">
              {createCase.error.message}
            </p>
          )}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={!canSubmit}>
              {createCase.isPending ? 'Reporting…' : 'Report case'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
