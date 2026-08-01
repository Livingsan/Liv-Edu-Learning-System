import httpx
import asyncio

async def test():
    try:
        client = httpx.AsyncClient(timeout=30)
        print("Sending request...")
        resp = await client.post(
            'http://127.0.0.1:11434/api/chat',
            json={'model': 'mistral', 'messages': [{'role': 'user', 'content': 'hi'}], 'stream': False}
        )
        print('STATUS:', resp.status_code)
        print('BODY:', resp.text)
    except Exception as e:
        print("EXCEPTION:", str(e))

asyncio.run(test())
