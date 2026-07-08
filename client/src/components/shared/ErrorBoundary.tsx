import { Component, ReactNode } from 'react';
import { AlertOctagon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface Props {
  children: ReactNode;
  onReset?: () => void;
}

interface State {
  error: Error | null;
}

/**
 * Catches genuine render-time bugs — NOT the same thing as a query/mutation
 * error, which every page already handles inline via isError (see
 * DashboardPage, CaseListPage, CaseDetailPage). Those are expected,
 * recoverable states rendered as part of the UI. This is the backstop for
 * the unexpected: a bug that throws during render, which would otherwise
 * blank the entire page with no way back except a manual refresh.
 *
 * Must be a class component — React only supports catching render errors
 * via getDerivedStateFromError/componentDidCatch, no hook equivalent exists.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // eslint-disable-next-line no-console
    console.error('Unhandled render error:', error, info.componentStack);
  }

  handleRetry = () => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div className="container flex min-h-[60vh] items-center justify-center py-8">
          <Card className="max-w-md">
            <CardHeader>
              <div className="flex items-center gap-2 text-destructive">
                <AlertOctagon className="h-5 w-5" aria-hidden="true" />
                <CardTitle>Something went wrong</CardTitle>
              </div>
              <CardDescription>
                An unexpected error occurred while rendering this page. This has been logged.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="rounded-md bg-muted p-3 font-mono text-xs text-muted-foreground">
                {this.state.error.message}
              </p>
              <Button onClick={this.handleRetry}>Try again</Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
