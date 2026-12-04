import React from "react";
import { User, Mail, Building, Globe, Lock, Eye, EyeOff } from "lucide-react";
import ReCAPTCHA from "react-google-recaptcha";

export function isValidHttpsWebsite(value) {
  const trimmed = (value || "").trim();
  if (!/^https:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(parsed.hostname) && /\.[a-z]{2,}$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

export default function RegisterRecruiterForm({
  recruiterReg,
  setRecruiterReg,
  showRecPass,
  setShowRecPass,
  showRecConfirmPass,
  setShowRecConfirmPass,
  recaptchaRef,
  setCaptchaToken,
  theme = "dark",
  loading,
  onSubmit,
  onSwitchToLogin
}) {
  return (
    <form onSubmit={onSubmit} className="auth-form-wrap">
      <div className="auth-form-row">
        <div className="auth-input-group">
          <label>Full Name</label>
          <div className="auth-input-box">
            <img src="/sidebar/profile.svg" alt="Profile" className="input-icon" style={{ width: 16, height: 16 }} />
            <input
              type="text"
              placeholder="e.g. Sarah Jenkins"
              value={recruiterReg.fullName}
              onChange={(e) => setRecruiterReg({ ...recruiterReg, fullName: e.target.value })}
              className="auth-input"
              required
            />
          </div>
        </div>

        <div className="auth-input-group">
          <label>Work Email</label>
          <div className="auth-input-box">
            <svg width="16" height="16" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="input-icon">
              <path d="M32.3916 6.77502H7.60832C6.50325 6.77502 5.44344 7.21401 4.66204 7.99541C3.88064 8.77681 3.44165 9.83662 3.44165 10.9417V29.0584C3.44165 30.1634 3.88064 31.2232 4.66204 32.0046C5.44344 32.786 6.50325 33.225 7.60832 33.225H32.3916C33.4967 33.225 34.5565 32.786 35.3379 32.0046C36.1193 31.2232 36.5583 30.1634 36.5583 29.0584V10.9417C36.5583 9.83662 36.1193 8.77681 35.3379 7.99541C34.5565 7.21401 33.4967 6.77502 32.3916 6.77502ZM7.60832 8.44169H32.3916C33.0224 8.44027 33.63 8.67891 34.0912 9.10916C34.5524 9.53941 34.8327 10.129 34.875 10.7584C30.7583 12.9584 26.625 15.1417 22.4916 17.3417C21.9334 17.6937 21.3416 17.9896 20.725 18.225C20.2415 18.3208 19.7432 18.3123 19.2632 18.2002C18.7833 18.0881 18.3327 17.875 17.9417 17.575C15.575 16.325 13.2083 15.0584 10.8583 13.8084C8.95832 12.8084 7.02498 11.7917 5.12498 10.775C5.16324 10.1427 5.44168 9.54898 5.90331 9.11523C6.36494 8.68148 6.97488 8.44053 7.60832 8.44169ZM34.8916 29.0584C34.8916 29.7214 34.6283 30.3573 34.1594 30.8261C33.6906 31.295 33.0547 31.5584 32.3916 31.5584H7.60832C6.94528 31.5584 6.30939 31.295 5.84055 30.8261C5.37171 30.3573 5.10832 29.7214 5.10832 29.0584V12.6667C9.04165 14.7334 12.9583 16.8334 16.8916 18.9167C17.5942 19.3479 18.3508 19.6842 19.1417 19.9167C20.299 20.1052 21.4852 19.862 22.475 19.2334C24.8916 17.9667 27.2917 16.6834 29.7083 15.4167C31.4417 14.4834 33.1583 13.5834 34.8916 12.6667V29.0584Z" fill="black" stroke="black" strokeWidth="1"/>
            </svg>
            <input
              type="email"
              placeholder="sarah@company.com"
              value={recruiterReg.email}
              onChange={(e) => setRecruiterReg({ ...recruiterReg, email: e.target.value })}
              className="auth-input"
              required
            />
          </div>
        </div>
      </div>

      <div className="auth-form-row">
        <div className="auth-input-group">
          <label>Company Name</label>
          <div className="auth-input-box">
            <Building size={16} className="input-icon" />
            <input
              type="text"
              placeholder="Acme Technologies"
              value={recruiterReg.companyName}
              onChange={(e) => setRecruiterReg({ ...recruiterReg, companyName: e.target.value })}
              className="auth-input"
              required
            />
          </div>
        </div>

        <div className="auth-input-group">
          <label>Company Website</label>
          <div
            className="auth-input-box"
            style={
              recruiterReg.companyWebsite.trim() && !isValidHttpsWebsite(recruiterReg.companyWebsite)
                ? { borderColor: "#ef4444" }
                : undefined
            }
          >
            <Globe size={16} className="input-icon" />
            <input
              type="url"
              placeholder="https://company.com"
              pattern="https://([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(/.*)?"
              title="Enter a valid https:// website URL (e.g. https://company.com)"
              value={recruiterReg.companyWebsite}
              onChange={(e) => {
                const val = e.target.value;
                if (val.trim() && !isValidHttpsWebsite(val)) {
                  e.target.setCustomValidity("Please enter a valid https:// website URL (e.g. https://company.com)");
                } else {
                  e.target.setCustomValidity("");
                }
                setRecruiterReg({ ...recruiterReg, companyWebsite: val });
              }}
              className="auth-input"
            />
          </div>
          {recruiterReg.companyWebsite.trim() && !isValidHttpsWebsite(recruiterReg.companyWebsite) && (
            <span style={{ fontSize: 11, color: "#ef4444", marginTop: 3, display: "block" }}>
              Only valid https:// URLs are accepted (e.g. https://company.com)
            </span>
          )}
        </div>
      </div>

      <div className="auth-form-row">
        <div className="auth-input-group">
          <label>Password</label>
          <div className="auth-input-box">
            <img src="/landing/lock.svg" alt="Lock" className="input-icon" style={{ width: 16, height: 16 }} />
            <input
              type={showRecPass ? "text" : "password"}
              placeholder="Min. 6 chars"
              value={recruiterReg.password}
              onChange={(e) => setRecruiterReg({ ...recruiterReg, password: e.target.value })}
              className="auth-input"
              minLength={6}
              required
            />
            <button
              type="button"
              className="auth-pass-toggle"
              onClick={() => setShowRecPass(!showRecPass)}
              aria-label="Toggle password visibility"
            >
              {showRecPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="auth-input-group">
          <label>Confirm Password</label>
          <div className="auth-input-box">
            <img src="/landing/lock.svg" alt="Lock" className="input-icon" style={{ width: 16, height: 16 }} />
            <input
              type={showRecConfirmPass ? "text" : "password"}
              placeholder="Confirm password"
              value={recruiterReg.confirmPassword}
              onChange={(e) => setRecruiterReg({ ...recruiterReg, confirmPassword: e.target.value })}
              className="auth-input"
              minLength={6}
              required
            />
            <button
              type="button"
              className="auth-pass-toggle"
              onClick={() => setShowRecConfirmPass(!showRecConfirmPass)}
              aria-label="Toggle confirm password visibility"
            >
              {showRecConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
      </div>

      <div className="auth-form-row auth-recruiter-captcha-row">
        <div className="auth-captcha-col" style={{ width: "100%" }}>
          <label>Verification</label>
          <div className={`auth-captcha-wrapper auth-captcha-wrapper-full ${theme === "dark" ? "theme-dark" : "theme-light"}`}>
            <ReCAPTCHA
              key={theme}
              ref={recaptchaRef}
              sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
              theme={theme === "light" ? "light" : "dark"}
              onChange={(token) => setCaptchaToken(token)}
            />
          </div>
        </div>
      </div>

      <button type="submit" className="auth-submit-btn" disabled={loading}>
        {loading ? "Sending verification code..." : "Create Recruiter Account"}
      </button>

      <div className="auth-switch-prompt">
        Already have an account?
        <button type="button" onClick={onSwitchToLogin}>
          Login
        </button>
      </div>
    </form>
  );
}
