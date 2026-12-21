"use client";

import { useState, type FormEvent } from "react";
import { Field, FormActions, FormError } from "./FormBits";
import { ResultCard } from "./ResultCard";
import { RiskZoneDetails } from "./risk-zone/RiskZoneDetails";
import { useCheck } from "./useCheck";
import { SAMPLES } from "../lib/data/samples";

export function AppCheckForm() {
  const [appName, setAppName] = useState("");
  const [claimedPublisher, setClaimedPublisher] = useState("");
  const [platform, setPlatform] = useState("android");
  const [installSource, setInstallSource] = useState("unknown");
  const [packageId, setPackageId] = useState("");
  const [storeUrl, setStoreUrl] = useState("");
  const [permissions, setPermissions] = useState("");
  const [unsolicited, setUnsolicited] = useState(false);
  const [remoteControl, setRemoteControl] = useState(false);
  const { result, errorMessage, fieldErrors, loading, submit, clear } = useCheck();

  const reset = () => {
    setAppName(""); setClaimedPublisher(""); setPlatform("android");
    setInstallSource("unknown"); setPackageId(""); setStoreUrl("");
    setPermissions(""); setUnsolicited(false); setRemoteControl(false);
    clear();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const permissionList = permissions.split(",").map((p) => p.trim()).filter(Boolean);
    void submit({
      kind: "app",
      appName,
      ...(claimedPublisher.trim() ? { claimedPublisher: claimedPublisher.trim() } : {}),
      platform,
      installSource,
      ...(packageId.trim() ? { packageId: packageId.trim() } : {}),
      ...(storeUrl.trim() ? { storeUrl: storeUrl.trim() } : {}),
      ...(permissionList.length ? { permissions: permissionList } : {}),
      unsolicitedExternalInstall: unsolicited,
      remoteControlRequest: remoteControl,
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <p className="hint">
        Provide at least one identifier (package ID or store link) or a known
        install source. The app file itself is never examined or installed.
      </p>
      <Field label="App name" htmlFor="app-name" error={fieldErrors.appName}>
        <input id="app-name" type="text" value={appName} onChange={(e) => setAppName(e.target.value)} required />
      </Field>
      <Field label="Claimed publisher (optional)" htmlFor="app-publisher" error={fieldErrors.claimedPublisher}>
        <input id="app-publisher" type="text" value={claimedPublisher} onChange={(e) => setClaimedPublisher(e.target.value)} />
      </Field>
      <Field label="Platform" htmlFor="app-platform" error={fieldErrors.platform}>
        <select id="app-platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
          <option value="android">Android</option>
          <option value="ios">iOS</option>
          <option value="other">Other</option>
        </select>
      </Field>
      <Field label="Install source" htmlFor="app-source" error={fieldErrors.installSource}>
        <select id="app-source" value={installSource} onChange={(e) => setInstallSource(e.target.value)}>
          <option value="unknown">I don’t know / unknown</option>
          <option value="play-store">Google Play Store</option>
          <option value="app-store">Apple App Store</option>
          <option value="official-website">Official website</option>
          <option value="external-file">External file (APK etc.)</option>
        </select>
      </Field>
      <Field label="Package ID (optional)" htmlFor="app-package" hint="e.g. com.campusaid.official" error={fieldErrors.packageId}>
        <input id="app-package" type="text" value={packageId} onChange={(e) => setPackageId(e.target.value)} />
      </Field>
      <Field label="Store URL (optional)" htmlFor="app-store" error={fieldErrors.storeUrl}>
        <input id="app-store" type="text" value={storeUrl} onChange={(e) => setStoreUrl(e.target.value)} />
      </Field>
      <Field label="Requested permissions (optional, user-reported)" htmlFor="app-perms" hint="Comma-separated, as shown when you installed it." error={fieldErrors.permissions}>
        <input id="app-perms" type="text" value={permissions} onChange={(e) => setPermissions(e.target.value)} />
      </Field>
      <label className="checkbox-row">
        <input type="checkbox" checked={unsolicited} onChange={(e) => setUnsolicited(e.target.checked)} />
        <span>An unsolicited message directed me to install an external file</span>
      </label>
      <label className="checkbox-row">
        <input type="checkbox" checked={remoteControl} onChange={(e) => setRemoteControl(e.target.checked)} />
        <span>I was asked to grant remote control of my device</span>
      </label>
      <FormActions
        loading={loading}
        submitLabel="Check this app"
        onSample={() => {
          setAppName(SAMPLES.app.appName);
          setClaimedPublisher(SAMPLES.app.claimedPublisher);
          setPlatform(SAMPLES.app.platform);
          setInstallSource(SAMPLES.app.installSource);
          setPackageId(SAMPLES.app.packageId);
          setUnsolicited(SAMPLES.app.unsolicitedExternalInstall);
          setRemoteControl(SAMPLES.app.remoteControlRequest);
        }}
        onClear={reset}
      />
      <FormError message={errorMessage} />
      {result && (
        <>
          <ResultCard result={result} />
          <RiskZoneDetails result={result} />
        </>
      )}
    </form>
  );
}
