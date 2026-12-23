package main

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"fmt"
	"io"
	"math/big"
	"net"
	"net/http"
	"time"
)

// Each exercise owns both endpoints. No destination, URL or payload comes from the UI.
type labRun struct {
	Test, Summary, Filter string
	Port                  int
	Millis                float64
}

const labText = "Network Studio training echo"

func practice(name string) (labRun, error) {
	r := labRun{Test: name}
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	start := time.Now()
	var err error
	switch name {
	case "tcp", "ipv6", "udp":
		err = r.echo(ctx)
	case "http", "https":
		err = r.web(ctx)
	default:
		return r, errors.New("Choose tcp, udp, ipv6, http or https.")
	}
	r.Millis = float64(time.Since(start).Microseconds()) / 1000
	if err != nil {
		return r, fmt.Errorf("Local %s test failed. %w", name, err)
	}
	return r, nil
}

func (r *labRun) echo(ctx context.Context) error {
	end, _ := ctx.Deadline()
	network, addr := "tcp4", "127.0.0.1:0"
	if r.Test == "ipv6" {
		network, addr = "tcp6", "[::1]:0"
	}
	var target string
	if r.Test == "udp" {
		network = "udp4"
		server, e := net.ListenPacket(network, addr)
		if e != nil {
			return e
		}
		defer server.Close()
		server.SetDeadline(end)
		target = server.LocalAddr().String()
		r.Port = server.LocalAddr().(*net.UDPAddr).Port
		go func() {
			var b [64]byte
			n, peer, err := server.ReadFrom(b[:])
			if err == nil && peer.(*net.UDPAddr).IP.IsLoopback() && string(b[:n]) == labText {
				server.WriteTo(b[:n], peer)
			}
		}()
	} else {
		server, e := net.Listen(network, addr)
		if e != nil {
			return e
		}
		defer server.Close()
		target = server.Addr().String()
		r.Port = server.Addr().(*net.TCPAddr).Port
		go func() {
			c, err := server.Accept()
			if err != nil {
				return
			}
			defer c.Close()
			c.SetDeadline(end)
			var b [len(labText)]byte
			if _, err = io.ReadFull(c, b[:]); err == nil && string(b[:]) == labText {
				c.Write(b[:])
			}
		}()
	}
	c, err := (&net.Dialer{}).DialContext(ctx, network, target)
	if err != nil {
		return err
	}
	defer c.Close()
	c.SetDeadline(end)
	if _, err = c.Write([]byte(labText)); err != nil {
		return err
	}
	var b [len(labText)]byte
	if _, err = io.ReadFull(c, b[:]); err != nil {
		return err
	}
	if string(b[:]) != labText {
		return errors.New("Echo mismatch")
	}
	r.Summary = fmt.Sprintf("%s returned %d matching bytes.", target, len(b))
	r.Filter = fmt.Sprintf("proto=%s port=%d", network[:3], r.Port)
	return nil
}

func labTLS() (*tls.Config, *tls.Config, error) {
	public, key, e := ed25519.GenerateKey(rand.Reader)
	if e != nil {
		return nil, nil, e
	}
	now := time.Now()
	template := &x509.Certificate{SerialNumber: big.NewInt(1), NotBefore: now.Add(-time.Minute), NotAfter: now.Add(10 * time.Minute), IPAddresses: []net.IP{net.IPv4(127, 0, 0, 1)}, KeyUsage: x509.KeyUsageDigitalSignature, ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth}}
	der, e := x509.CreateCertificate(rand.Reader, template, template, public, key)
	if e != nil {
		return nil, nil, e
	}
	cert, e := x509.ParseCertificate(der)
	if e != nil {
		return nil, nil, e
	}
	roots := x509.NewCertPool()
	roots.AddCert(cert)
	return &tls.Config{MinVersion: tls.VersionTLS13, Certificates: []tls.Certificate{{Certificate: [][]byte{der}, PrivateKey: key}}}, &tls.Config{RootCAs: roots, MinVersion: tls.VersionTLS13}, nil
}

func (r *labRun) web(ctx context.Context) error {
	listener, e := net.Listen("tcp4", "127.0.0.1:0")
	if e != nil {
		return e
	}
	defer listener.Close()
	r.Port = listener.Addr().(*net.TCPAddr).Port
	r.Filter = fmt.Sprintf("proto=tcp port=%d", r.Port)
	url := r.Test + "://" + listener.Addr().String() + "/welcome"
	transport := &http.Transport{DisableKeepAlives: true}
	defer transport.CloseIdleConnections()
	if r.Test == "https" {
		server, client, e := labTLS()
		if e != nil {
			return e
		}
		transport.TLSClientConfig = client
		listener = tls.NewListener(listener, server)
	}
	srv := &http.Server{ReadTimeout: 2 * time.Second, WriteTimeout: 2 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, q *http.Request) {
		if q.Method != "GET" || q.URL.Path != "/welcome" {
			http.NotFound(w, q)
			return
		}
		io.WriteString(w, labText)
	})}
	defer srv.Close()
	go srv.Serve(listener)
	req, e := http.NewRequestWithContext(ctx, "GET", url, nil)
	if e != nil {
		return e
	}
	res, e := transport.RoundTrip(req)
	if e != nil {
		return e
	}
	defer res.Body.Close()
	body, e := io.ReadAll(io.LimitReader(res.Body, 128))
	if e != nil {
		return e
	}
	if res.StatusCode != 200 || string(body) != labText {
		return errors.New("Unexpected HTTP reply")
	}
	r.Summary = "GET /welcome → 200 OK"
	if r.Test == "https" {
		if res.TLS == nil || len(res.TLS.VerifiedChains) == 0 {
			return errors.New("Missing verified TLS connection")
		}
		r.Summary += " · TLS 1.3 · temporary certificate verified"
	}
	return nil
}
