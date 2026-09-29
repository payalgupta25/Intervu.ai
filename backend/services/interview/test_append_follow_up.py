from db.interview_sessions import append_follow_up


def main():

    session_id = "6bf53a26-6213-4c48-8aa2-07b148b565ec"

    result = append_follow_up(
        session_id=session_id,
        question_id="q_01",
        follow_up={
            "id": "q_01_f1",
            "question": (
                "How do you handle connection drops or "
                "reconnections with Socket.IO?"
            )
        }
    )

    print("\nUPDATED SESSION:")
    print(result)


if __name__ == "__main__":
    main()