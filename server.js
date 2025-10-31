const express = require('express');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(express.json());

const PAYMONGO_SECRET = process.env.PAYMONGO_SECRET;
const PORT = process.env.PORT || 3000;

app.post('/create-qrph', async (req, res) => {
    try {

        const intent = await axios.post(
            'https://api.paymongo.com/v1/payment_intents',
            {
                data: {
                    attributes: {
                        amount: req.body.amount,
                        currency: 'PHP',
                        payment_method_allowed: ['qrph'],
                        description: req.body.description || 'SSVM Payment'
                    }
                }
            },
            {
                headers: {
                    Authorization: `Basic ${Buffer.from(PAYMONGO_SECRET + ':').toString('base64')}`
                }
            }
        );

        const intentId = intent.data.data.id;
        const clientKey = intent.data.data.attributes.client_key;



        const method = await axios.post(
            'https://api.paymongo.com/v1/payment_methods',
            {
                data: {
                    attributes: {
                        type: 'qrph',
                        billing: {
                            name: req.body.name, 
                            email: req.body.email
                        }
                    }
                }
            },
            {
                headers: {
                    Authorization: `Basic ${Buffer.from(PAYMONGO_SECRET + ':').toString('base64')}`
                }
            }

        );

        const methodId = method.data.data.id;




        const attach = await axios.post(
            `https://api.paymongo.com/v1/payment_intents/${intentId}/attach`,
            {
                data: {
                    attributes: {
                        payment_method: methodId,
                        client_key: clientKey
                    }
                }
            },
            {
                headers: {
                    Authorization: `Basic ${Buffer.from(PAYMONGO_SECRET + ':').toString('base64')}`
                }
            }

        );


        res.json({
            intentId, 
            clientKey,
            qr: attach.data.data.attributes.next_action.code.image_url
        });

    }
    catch(err) {
        console.error(err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to create QR Ph payment' });
    }
});



app.get('/payment-status/:intentId', async (req, res) => {
  try {
    const intent = await axios.get(
      `https://api.paymongo.com/v1/payment_intents/${req.params.intentId}`,
      { headers: { Authorization: `Basic ${Buffer.from(PAYMONGO_SECRET + ':').toString('base64')}` } }
    );

    res.json({ status: intent.data.data.attributes.status });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch status' });
  }
});




app.listen(PORT, () => console.log(`Server is running at http://localhost:${PORT}`));


