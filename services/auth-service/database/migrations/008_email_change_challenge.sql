ALTER TABLE verification_challenges
DROP CONSTRAINT verification_challenge_type_check;

ALTER TABLE verification_challenges
ADD CONSTRAINT verification_challenge_type_check
CHECK (
    challenge_type IN (
        'email_verification',
        'email_otp',
        'password_reset',
        'email_change'
    )
);
