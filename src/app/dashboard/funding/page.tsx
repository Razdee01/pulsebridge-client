import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function FundingPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
          Dashboard
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
          Funding
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Funding information will be available here soon.
        </p>
      </div>

      <Card className="border-slate-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-slate-950">
            Funding
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            This page is ready for the funding feature.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
