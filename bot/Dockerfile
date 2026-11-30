FROM python:3.12-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1
COPY feedback_bot.py ./
RUN mkdir -p /data

CMD ["python", "feedback_bot.py"]
